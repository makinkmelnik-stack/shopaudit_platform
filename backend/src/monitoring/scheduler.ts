/**
 * Lightweight monitoring scheduler (Phase 2). No external queue/cron: a single
 * interval picks up due monitors (`enabled` && `nextRunAt <= now`), runs them
 * with bounded concurrency and reschedules each. Opt-in via MONITORING_ENABLED.
 *
 * This is the TS analogue of "Celery Beat" from the strategy doc — adequate for
 * a single instance; swap for BullMQ if you scale horizontally.
 */
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { prisma } from "../lib/prisma";
import { roleToPlan } from "../config/plans";
import { mapLimit } from "../utils/concurrency";
import { runMonitorCheck } from "./checks";
import { applyResult } from "../modules/monitoring/monitoring.service";

const BATCH_LIMIT = 50; // max monitors processed per tick

let running = false;

/** One scheduler pass: find due monitors, run those whose owner still has the plan. */
export async function runDueMonitors(now = new Date()): Promise<number> {
  const due = await prisma.monitor.findMany({
    where: { enabled: true, nextRunAt: { lte: now } },
    orderBy: { nextRunAt: "asc" },
    take: BATCH_LIMIT,
    include: {
      store: { select: { name: true, url: true, sitemapUrl: true } },
      user: { select: { role: true } },
    },
  });

  // Respect plan gating: skip monitors whose owner downgraded below Basic.
  const eligible = due.filter((m) => roleToPlan(m.user.role).features.monitoring);

  // Reschedule the ineligible ones too — otherwise they stay "due" forever
  // and get re-fetched on every tick for nothing.
  const skipped = due.filter((m) => !eligible.includes(m));
  if (skipped.length > 0) {
    await Promise.all(
      skipped.map((m) =>
        prisma.monitor.update({
          where: { id: m.id },
          data: { nextRunAt: new Date(now.getTime() + m.intervalMin * 60_000) },
        })
      )
    );
  }

  await mapLimit(eligible, env.MONITOR_CONCURRENCY, async (m) => {
    try {
      const result = await runMonitorCheck(m.type, m.store);
      await applyResult(m, result);
    } catch (err) {
      logger.error("monitor_run_failed", { monitorId: m.id, err: String(err) });
    }
  });

  return eligible.length;
}

export function startMonitoringScheduler(): void {
  if (!env.MONITORING_ENABLED) {
    logger.info("monitoring_scheduler_disabled");
    return;
  }
  logger.info("monitoring_scheduler_started", { tickMs: env.MONITOR_TICK_MS });

  setInterval(() => {
    if (running) return; // skip if the previous tick is still in flight
    running = true;
    void runDueMonitors()
      .then((count) => {
        if (count > 0) logger.info("monitoring_tick", { processed: count });
      })
      .catch((err) => logger.error("monitoring_tick_failed", { err: String(err) }))
      .finally(() => {
        running = false;
      });
  }, env.MONITOR_TICK_MS).unref(); // don't keep the process alive for the timer
}
