/**
 * Process entry point: start HTTP server + graceful shutdown.
 */
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { prisma } from "./lib/prisma";
import { startMonitoringScheduler } from "./monitoring/scheduler";

async function main() {
  // Verify DB connectivity early — fail fast with a clear message.
  await prisma.$connect();
  logger.info("db_connected");

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info("server_started", { port: env.PORT, env: env.NODE_ENV });
  });

  // Phase 2 — background monitoring (opt-in via MONITORING_ENABLED).
  startMonitoringScheduler();

  const shutdown = async (signal: string) => {
    logger.info("shutdown_start", { signal });
    server.close(async () => {
      await prisma.$disconnect();
      logger.info("shutdown_done");
      process.exit(0);
    });
    // Force-exit if close hangs.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((err) => {
  logger.error("fatal_startup_error", { err: String(err) });
  process.exit(1);
});
