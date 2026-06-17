import type { Prisma, Severity } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { paginate, toSkipTake } from "../../utils/pagination";
import { runAudit } from "../../audit-engine/runner";
import { scoreAudit, gradeFor } from "../../audit-engine/scorer";
import { runChecks } from "../../audit-engine/checks";
import { fetchPage } from "../../audit-engine/crawler";
import { diffSnapshots, type PageSignals, type PageChange } from "../../audit-engine/signals";
import { aggregateIssues, type IssueRow } from "../../audit-engine/summary";
import { buildAuditPdf } from "./pdf";
import { resolvePublicBranding } from "../branding/branding";
import { fetchPsi, type PsiStrategy } from "../../audit-engine/psi";
import { discoverPlatformUrls, type PlatformId } from "../../audit-engine/platform";
import { roleToPlan, planRank } from "../../config/plans";
import { env } from "../../config/env";
import { decrypt, encryptionReady } from "../../lib/crypto";
import { assertPlanFeature } from "../../lib/planGuard";
import { assertSafeTargetUrl } from "../../lib/urlGuard";
import { notificationsService } from "../notifications/notifications.service";

/** Decrypt a stored credential; tolerate a missing/rotated encryption key. */
function tryDecrypt(value: string | null): string | null {
  if (!value || !encryptionReady()) return null;
  try {
    return decrypt(value);
  } catch {
    return null;
  }
}
import type { AuditListQuery, IssueListQuery } from "./audits.schemas";

export const auditsService = {
  /** Create a PENDING audit and process it in the background (demo queue). */
  async start(userId: string, storeId: string) {
    const store = await prisma.store.findFirst({ where: { id: storeId, userId } });
    if (!store) throw AppError.notFound("Магазин не знайдено");

    const audit = await prisma.audit.create({
      data: { storeId, userId, status: "PENDING" },
    });

    // Fire-and-forget. In production this would be a real queue (BullMQ).
    void this.process(audit.id, store.id, userId, store.url).catch((err) =>
      logger.error("audit_process_failed", { auditId: audit.id, err: String(err) })
    );

    return audit;
  },

  /** Execute the audit engine and persist results + issues. */
  async process(auditId: string, storeId: string, userId: string, baseUrl: string) {
    await prisma.audit.update({
      where: { id: auditId },
      data: { status: "RUNNING", startedAt: new Date() },
    });

    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      const plan = roleToPlan(user?.role ?? "FREE");
      const deepAnalysis = planRank(plan.id) >= planRank("standard");

      const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { name: true, platform: true, platformKey: true, platformSecret: true },
      });

      // Premium: discover product URLs via the platform API (deeper than
      // sitemap); fall back to sitemap/spider on any failure.
      let platformUrls: string[] | undefined;
      if (store && store.platform !== "NONE" && plan.features.apiAccess) {
        platformUrls = await discoverPlatformUrls({
          url: baseUrl,
          platform: store.platform as PlatformId,
          key: tryDecrypt(store.platformKey),
          secret: tryDecrypt(store.platformSecret),
        }).catch((err) => {
          logger.warn("platform_discovery_failed", { storeId, err: String(err) });
          return undefined;
        });
        if (platformUrls && platformUrls.length === 0) platformUrls = undefined;
      }

      const result = await runAudit(baseUrl, {
        checkImages: deepAnalysis,
        urls: platformUrls,
      });
      const { changes, changesCount } = await this.detectChanges(
        storeId,
        auditId,
        plan.features.changeDetection,
        result.signals
      );

      await prisma.$transaction([
        prisma.audit.update({
          where: { id: auditId },
          data: {
            status: "COMPLETED",
            finishedAt: new Date(),
            mode: result.mode,
            score: result.score,
            grade: result.grade,
            pagesTotal: result.pagesTotal,
            pagesWithIssues: result.pagesWithIssues,
            issuesCount: result.findings.length,
            criticalCount: result.criticalCount,
            warningCount: result.warningCount,
            infoCount: result.infoCount,
            changesCount,
            signals: result.signals as unknown as Prisma.InputJsonValue,
            changes: changes as unknown as Prisma.InputJsonValue,
          },
        }),
        prisma.issue.createMany({
          data: result.findings.map((f) => ({
            auditId,
            pageUrl: f.pageUrl,
            type: f.type,
            severity: f.severity as Severity,
            message: f.message,
          })),
        }),
      ]);
      logger.info("audit_saved", { auditId, score: result.score, changes: changesCount });

      // Deliver an audit summary to Slack/Discord channels (fire-and-forget).
      void notificationsService
        .notifyAuditComplete(userId, {
          storeName: store?.name ?? "Магазин",
          score: result.score,
          grade: result.grade,
          critical: result.criticalCount,
          warning: result.warningCount,
          info: result.infoCount,
          reportUrl: `${env.APP_URL}/dashboard/audits/${auditId}`,
        })
        .catch((err) => logger.error("audit_notify_failed", { err: String(err) }));
    } catch (err) {
      await prisma.audit.update({
        where: { id: auditId },
        data: {
          status: "FAILED",
          finishedAt: new Date(),
          errorMessage: (err as Error).message.slice(0, 500),
        },
      });
    }
  },

  /**
   * Diff this audit's page signals against the previous completed audit for the
   * store. Only computed for plans with change detection (Standard+).
   */
  async detectChanges(
    storeId: string,
    auditId: string,
    enabled: boolean,
    signals: PageSignals[]
  ): Promise<{ changes: PageChange[]; changesCount: number }> {
    if (!enabled) return { changes: [], changesCount: 0 };

    const prev = await prisma.audit.findFirst({
      where: { storeId, status: "COMPLETED", id: { not: auditId } },
      orderBy: { createdAt: "desc" },
      select: { signals: true },
    });
    if (!prev?.signals) return { changes: [], changesCount: 0 };

    const prevSignals = prev.signals as unknown as PageSignals[];
    const changes = diffSnapshots(prevSignals, signals);
    return { changes, changesCount: changes.length };
  },

  /** On-demand PageSpeed / Core Web Vitals for a URL (Standard+). */
  async pageSpeed(userId: string, url: string, strategy: PsiStrategy) {
    assertSafeTargetUrl(url);
    await assertPlanFeature(userId, "pageSpeed", "PageSpeed доступний з тарифу Standard");
    return fetchPsi(url, strategy);
  },

  /**
   * Report summary for the redesigned report UI: issues grouped by type with
   * impact samples, passed checks, worst pages and the previous audit's score
   * (health trend).
   */
  async summary(userId: string, auditId: string) {
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      select: { id: true, storeId: true, pagesTotal: true, createdAt: true },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");

    const [issues, previous] = await Promise.all([
      prisma.issue.findMany({
        where: { auditId, status: "OPEN" },
        select: { type: true, severity: true, pageUrl: true },
      }),
      prisma.audit.findFirst({
        where: {
          storeId: audit.storeId,
          status: "COMPLETED",
          id: { not: auditId },
          createdAt: { lt: audit.createdAt },
        },
        orderBy: { createdAt: "desc" },
        select: { score: true, createdAt: true },
      }),
    ]);

    return {
      ...aggregateIssues(issues as IssueRow[], audit.pagesTotal),
      previousScore: previous?.score ?? null,
      previousAt: previous?.createdAt ?? null,
    };
  },

  /** Server-side PDF report (white-label branded when the plan allows). */
  async pdfDocument(userId: string, auditId: string) {
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      include: {
        store: { select: { name: true, url: true } },
        user: { select: { role: true, branding: true } },
      },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");
    if (audit.status !== "COMPLETED") {
      throw AppError.badRequest("PDF доступний лише для завершених аудитів");
    }

    const summary = await this.summary(userId, auditId);
    const branding = resolvePublicBranding(
      audit.user.branding,
      roleToPlan(audit.user.role).features.whiteLabel
    );

    const doc = buildAuditPdf({
      storeName: audit.store.name,
      storeUrl: audit.store.url,
      createdAt: audit.createdAt,
      startedAt: audit.startedAt,
      finishedAt: audit.finishedAt,
      score: audit.score,
      grade: audit.grade,
      pagesTotal: audit.pagesTotal,
      pagesWithIssues: audit.pagesWithIssues,
      issuesCount: audit.issuesCount,
      criticalCount: audit.criticalCount,
      warningCount: audit.warningCount,
      infoCount: audit.infoCount,
      summary,
      brand: { name: branding.brandName, color: branding.color },
    });

    const stamp = audit.createdAt.toISOString().slice(0, 10);
    return { doc, filename: `audit-${audit.store.name.replace(/[^\wа-яіїєґА-ЯІЇЄҐ-]+/g, "_")}-${stamp}.pdf` };
  },

  /** Persisted change list for an audit (Standard+ produces non-empty). */
  async changes(userId: string, auditId: string) {
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      select: { changes: true, changesCount: true },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");
    return {
      changes: (audit.changes as unknown as PageChange[] | null) ?? [],
      changesCount: audit.changesCount,
    };
  },

  async list(userId: string, q: AuditListQuery) {
    const where: Prisma.AuditWhereInput = { userId };
    if (q.status) where.status = q.status;
    if (q.storeId) where.storeId = q.storeId;
    if (q.search) {
      where.store = { name: { contains: q.search, mode: "insensitive" } };
    }
    const { skip, take } = toSkipTake(q.page, q.pageSize);

    const [rows, total] = await Promise.all([
      prisma.audit.findMany({
        where,
        orderBy: { createdAt: q.sortDir },
        skip,
        take,
        include: { store: { select: { name: true, url: true } } },
      }),
      prisma.audit.count({ where }),
    ]);
    return paginate(rows, total, q.page, q.pageSize);
  },

  async getById(userId: string, id: string) {
    const audit = await prisma.audit.findFirst({
      where: { id, userId },
      include: { store: { select: { name: true, url: true } } },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");
    return audit;
  },

  async issues(userId: string, auditId: string, q: IssueListQuery) {
    // Ownership check
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      select: { id: true },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");

    const where: Prisma.IssueWhereInput = { auditId };
    if (q.severity) where.severity = q.severity;
    if (q.type) where.type = q.type;
    if (q.status) where.status = q.status;
    if (q.search) where.message = { contains: q.search, mode: "insensitive" };

    const { skip, take } = toSkipTake(q.page, q.pageSize);
    const [rows, total] = await Promise.all([
      prisma.issue.findMany({
        where,
        orderBy: [{ severity: "asc" }, { createdAt: "desc" }],
        skip,
        take,
      }),
      prisma.issue.count({ where }),
    ]);
    return paginate(rows, total, q.page, q.pageSize);
  },

  async setIssueStatus(
    userId: string,
    issueId: string,
    status: "OPEN" | "FIXED" | "IGNORED"
  ) {
    const issue = await prisma.issue.findFirst({
      where: { id: issueId, audit: { userId } },
      select: { id: true },
    });
    if (!issue) throw AppError.notFound("Проблему не знайдено");
    return prisma.issue.update({ where: { id: issueId }, data: { status } });
  },

  /** Landing-page instant single-page audit (no auth, no store). */
  async quick(url: string) {
    assertSafeTargetUrl(url); // public endpoint — must not probe internal hosts
    const page = await fetchPage(url);
    if (page.status >= 400 || !page.html) {
      throw AppError.badRequest(`Сайт повернув статус ${page.status}`);
    }
    const findings = runChecks({
      url,
      html: page.html,
      status: page.status,
      responseMs: page.responseMs,
      headers: page.headers,
      redirectCount: page.redirectCount,
    });
    const result = scoreAudit(findings, 1);

    const saved = await prisma.quickAudit.create({
      data: {
        url,
        score: result.score,
        grade: gradeFor(result.score),
        criticalCount: result.criticalCount,
        warningCount: result.warningCount,
        infoCount: result.infoCount,
        summary: result.findings.slice(0, 12) as unknown as Prisma.InputJsonValue,
      },
    });
    return saved;
  },
};
