/**
 * Express application factory: middleware stack + route mounting.
 * Kept separate from server.ts so it can be imported in tests.
 */
import express, { type Application } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";

import { corsOrigins, isDev } from "./config/env";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

import authRoutes from "./modules/auth/auth.routes";
import storesRoutes from "./modules/stores/stores.routes";
import auditsRoutes from "./modules/audits/audits.routes";
import analyticsRoutes from "./modules/analytics/analytics.routes";
import telegramRoutes from "./modules/telegram/telegram.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import adminRoutes from "./modules/admin/admin.routes";

export function createApp(): Application {
  const app = express();

  app.use(helmet());
  app.use(compression()); // gzip JSON responses — smaller payloads for lists/reports
  app.use(cors({ origin: corsOrigins, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  if (isDev) app.use(morgan("dev"));

  // Global rate limit (tighter limiter is applied to /audits/quick below).
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // Stricter limit for the public quick-audit endpoint (abuse protection).
  app.use(
    "/api/audits/quick",
    rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: true, legacyHeaders: false })
  );

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Feature routes
  app.use("/api/auth", authRoutes);
  app.use("/api/stores", storesRoutes);
  app.use("/api/audits", auditsRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/telegram", telegramRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/admin", adminRoutes);

  // 404 + error handler (must be last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
