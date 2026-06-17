import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { roleToPlan } from "../../config/plans";
import { assertPlanFeature } from "../../lib/planGuard";
import { aggregateIssues, type IssueRow } from "../../audit-engine/summary";
import {
  generateShareToken,
  looksLikeShareToken,
  resolvePublicBranding,
} from "./branding";
import type { UpsertBrandingInput } from "./branding.schemas";

const TOP_ISSUES = 50;

export const brandingService = {
  /** White-label is a Premium feature. */
  async assertAllowed(userId: string) {
    await assertPlanFeature(userId, "whiteLabel", "White-label доступний з тарифу Premium");
  },

  async get(userId: string) {
    return prisma.branding.findUnique({
      where: { userId },
      select: { brandName: true, logoUrl: true, color: true, updatedAt: true },
    });
  },

  async upsert(userId: string, input: UpsertBrandingInput) {
    await this.assertAllowed(userId);
    const data = {
      brandName: input.brandName,
      logoUrl: input.logoUrl || null,
      color: input.color || null,
    };
    return prisma.branding.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
      select: { brandName: true, logoUrl: true, color: true, updatedAt: true },
    });
  },

  /** Create (or return the existing) public share link for an audit. */
  async share(userId: string, auditId: string) {
    await this.assertAllowed(userId);
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      select: { id: true, status: true, shareToken: true },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");
    if (audit.status !== "COMPLETED") {
      throw AppError.badRequest("Поділитися можна лише завершеним аудитом");
    }
    if (audit.shareToken) return { shareToken: audit.shareToken };

    const shareToken = generateShareToken();
    await prisma.audit.update({ where: { id: auditId }, data: { shareToken } });
    logger.info("report_shared", { auditId });
    return { shareToken };
  },

  /** Revoke the public link. */
  async unshare(userId: string, auditId: string) {
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      select: { id: true },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");
    await prisma.audit.update({
      where: { id: auditId },
      data: { shareToken: null },
    });
    logger.info("report_unshared", { auditId });
  },

  /** Public branded report by share token — no auth. */
  async publicReport(token: string) {
    if (!looksLikeShareToken(token)) throw AppError.notFound("Звіт не знайдено");

    const audit = await prisma.audit.findUnique({
      where: { shareToken: token },
      include: {
        store: { select: { name: true, url: true } },
        user: { select: { role: true, branding: true } },
      },
    });
    if (!audit) throw AppError.notFound("Звіт не знайдено");

    // All open issues: the grouped summary needs full counts; the flat list
    // shown below the summary stays capped at TOP_ISSUES.
    const issues = await prisma.issue.findMany({
      where: { auditId: audit.id, status: "OPEN" },
      orderBy: [{ severity: "asc" }, { createdAt: "asc" }],
      select: { pageUrl: true, type: true, severity: true, message: true },
    });

    const whiteLabelAllowed = roleToPlan(audit.user.role).features.whiteLabel;
    return {
      report: {
        storeName: audit.store.name,
        storeUrl: audit.store.url,
        score: audit.score,
        grade: audit.grade,
        pagesTotal: audit.pagesTotal,
        criticalCount: audit.criticalCount,
        warningCount: audit.warningCount,
        infoCount: audit.infoCount,
        finishedAt: audit.finishedAt,
        issues: issues.slice(0, TOP_ISSUES),
      },
      summary: aggregateIssues(issues as IssueRow[], audit.pagesTotal),
      branding: resolvePublicBranding(audit.user.branding, whiteLabelAllowed),
    };
  },
};
