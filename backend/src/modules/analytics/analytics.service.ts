import { prisma } from "../../lib/prisma";

export const analyticsService = {
  /** Dashboard summary cards + recent activity for the current user. */
  async overview(userId: string) {
    const [
      storesCount,
      auditsCount,
      completedAudits,
      issueAgg,
      recentAudits,
      avgScore,
    ] = await Promise.all([
      prisma.store.count({ where: { userId } }),
      prisma.audit.count({ where: { userId } }),
      prisma.audit.count({ where: { userId, status: "COMPLETED" } }),
      prisma.issue.groupBy({
        by: ["severity"],
        where: { audit: { userId }, status: "OPEN" },
        _count: { _all: true },
      }),
      prisma.audit.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { store: { select: { name: true, url: true } } },
      }),
      prisma.audit.aggregate({
        where: { userId, status: "COMPLETED", score: { not: null } },
        _avg: { score: true },
      }),
    ]);

    const severity = { CRITICAL: 0, WARNING: 0, INFO: 0 };
    for (const row of issueAgg) {
      severity[row.severity] = row._count._all;
    }

    return {
      cards: {
        stores: storesCount,
        audits: auditsCount,
        completedAudits,
        avgScore: avgScore._avg.score ? Math.round(avgScore._avg.score) : null,
      },
      openIssuesBySeverity: severity,
      recentAudits,
    };
  },

  /** Score trend over the last N completed audits (for a line chart). */
  async scoreTrend(userId: string, limit = 12) {
    const audits = await prisma.audit.findMany({
      where: { userId, status: "COMPLETED", score: { not: null } },
      orderBy: { finishedAt: "desc" },
      take: limit,
      select: {
        id: true,
        score: true,
        finishedAt: true,
        store: { select: { name: true } },
      },
    });
    return audits.reverse(); // chronological for charts
  },

  /** Aggregate issue counts by type across all of the user's audits. */
  async issuesByType(userId: string) {
    const rows = await prisma.issue.groupBy({
      by: ["type"],
      where: { audit: { userId }, status: "OPEN" },
      _count: { _all: true },
      orderBy: { _count: { type: "desc" } },
    });
    return rows.map((r) => ({ type: r.type, count: r._count._all }));
  },
};
