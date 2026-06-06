import type { Prisma, Severity } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { paginate, toSkipTake } from "../../utils/pagination";
import { runAudit } from "../../audit-engine/runner";
import { scoreAudit, gradeFor } from "../../audit-engine/scorer";
import { runChecks } from "../../audit-engine/checks";
import { fetchPage } from "../../audit-engine/crawler";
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
    void this.process(audit.id, store.url).catch((err) =>
      logger.error("audit_process_failed", { auditId: audit.id, err: String(err) })
    );

    return audit;
  },

  /** Execute the audit engine and persist results + issues. */
  async process(auditId: string, baseUrl: string) {
    await prisma.audit.update({
      where: { id: auditId },
      data: { status: "RUNNING", startedAt: new Date() },
    });

    try {
      const result = await runAudit(baseUrl);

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
      logger.info("audit_saved", { auditId, score: result.score });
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
    const page = await fetchPage(url);
    if (page.status >= 400 || !page.html) {
      throw AppError.badRequest(`Сайт повернув статус ${page.status}`);
    }
    const findings = runChecks({
      url,
      html: page.html,
      status: page.status,
      responseMs: page.responseMs,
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
