import type { Monitor, MonitorState, MonitorType, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { assertPlanFeature } from "../../lib/planGuard";
import { runMonitorCheck, type MonitorResult } from "../../monitoring/checks";
import { notificationsService } from "../notifications/notifications.service";
import { shouldAlert } from "../notifications/notifications";
import type { ConfigureMonitorsInput } from "./monitoring.schemas";

function nextRun(intervalMin: number, from = new Date()): Date {
  return new Date(from.getTime() + intervalMin * 60_000);
}

export const monitoringService = {
  /** Block the action unless the user's plan includes monitoring. */
  async assertMonitoringAllowed(userId: string) {
    return assertPlanFeature(userId, "monitoring", "Моніторинг доступний з тарифу Basic");
  },

  /** All monitors across the user's stores (for the overview page). */
  async listForUser(userId: string) {
    return prisma.monitor.findMany({
      where: { userId },
      orderBy: [{ store: { name: "asc" } }, { type: "asc" }],
      include: { store: { select: { name: true, url: true } } },
    });
  },

  /** Monitors for one store the user owns. */
  async listForStore(userId: string, storeId: string) {
    await this.assertStoreOwner(userId, storeId);
    return prisma.monitor.findMany({
      where: { userId, storeId },
      orderBy: { type: "asc" },
    });
  },

  /**
   * Upsert the set of monitors for a store. Enabling a monitor schedules it to
   * run on the next scheduler tick (nextRunAt = now).
   */
  async configure(userId: string, storeId: string, input: ConfigureMonitorsInput) {
    await this.assertMonitoringAllowed(userId);
    await this.assertStoreOwner(userId, storeId);

    const now = new Date();
    const results = await prisma.$transaction(
      input.monitors.map((m) => {
        const intervalMin = m.intervalMin ?? 60;
        return prisma.monitor.upsert({
          where: { storeId_type: { storeId, type: m.type } },
          create: {
            storeId,
            userId,
            type: m.type,
            enabled: m.enabled,
            intervalMin,
            nextRunAt: m.enabled ? now : null,
          },
          update: {
            enabled: m.enabled,
            intervalMin,
            nextRunAt: m.enabled ? now : null,
          },
        });
      })
    );
    return results;
  },

  /** Run a monitor immediately and persist the result. */
  async runNow(userId: string, monitorId: string) {
    const monitor = await prisma.monitor.findFirst({
      where: { id: monitorId, userId },
      include: { store: { select: { name: true, url: true, sitemapUrl: true } } },
    });
    if (!monitor) throw AppError.notFound("Монітор не знайдено");
    await this.assertMonitoringAllowed(userId);

    const result = await runMonitorCheck(monitor.type, monitor.store);
    return applyResult(monitor, result);
  },

  /** Recent check history for one monitor. */
  async history(userId: string, monitorId: string, take = 30) {
    const monitor = await prisma.monitor.findFirst({
      where: { id: monitorId, userId },
      select: { id: true },
    });
    if (!monitor) throw AppError.notFound("Монітор не знайдено");
    return prisma.monitorCheck.findMany({
      where: { monitorId },
      orderBy: { createdAt: "desc" },
      take,
    });
  },

  async assertStoreOwner(userId: string, storeId: string) {
    const store = await prisma.store.findFirst({
      where: { id: storeId, userId },
      select: { id: true },
    });
    if (!store) throw AppError.notFound("Магазин не знайдено");
  },
};

/**
 * Persist a monitor run: write history + refresh the denormalised last* fields
 * and schedule the next run. Shared by manual runs and the scheduler.
 */
export async function applyResult(
  monitor: {
    id: string;
    intervalMin: number;
    lastState: MonitorState;
    userId: string;
    type: MonitorType;
    store: { name: string; url: string };
  },
  result: MonitorResult
): Promise<Monitor> {
  const now = new Date();
  const [, updated] = await prisma.$transaction([
    prisma.monitorCheck.create({
      data: {
        monitorId: monitor.id,
        state: result.state,
        message: result.message,
        meta: (result.meta ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    }),
    prisma.monitor.update({
      where: { id: monitor.id },
      data: {
        lastState: result.state,
        lastMessage: result.message,
        lastCheckedAt: now,
        nextRunAt: nextRun(monitor.intervalMin, now),
      },
    }),
  ]);
  logger.info("monitor_checked", { monitorId: monitor.id, state: result.state });

  // Fire a Slack/Discord alert on a meaningful state change (fire-and-forget).
  if (shouldAlert(monitor.lastState, result.state)) {
    void notificationsService
      .notifyMonitorAlert(monitor.userId, {
        storeName: monitor.store.name,
        storeUrl: monitor.store.url,
        monitorType: monitor.type,
        state: result.state,
        message: result.message,
      })
      .catch((err) => logger.error("monitor_alert_failed", { err: String(err) }));
  }
  return updated;
}

export const monitoringInternals = { nextRun };
export type { MonitorType };
