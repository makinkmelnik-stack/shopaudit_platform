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
import monitoringRoutes from "./modules/monitoring/monitoring.routes";
import integrationsRoutes from "./modules/integrations/integrations.routes";
import notificationsRoutes from "./modules/notifications/notifications.routes";
import apiKeysRoutes from "./modules/apikeys/apikeys.routes";
import v1Routes from "./modules/v1/v1.routes";
import { brandingRoutes, publicReportRoutes } from "./modules/branding/branding.routes";
import teamRoutes from "./modules/team/team.routes";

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

  // Tighter limit on auth endpoints — slows credential brute-forcing.
  app.use(
    "/api/auth",
    rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false })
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
  app.use("/api/monitoring", monitoringRoutes);
  app.use("/api/integrations", integrationsRoutes);
  app.use("/api/notifications", notificationsRoutes);
  app.use("/api/api-keys", apiKeysRoutes);
  app.use("/api/branding", brandingRoutes);
  app.use("/api/team", teamRoutes);
  // Public branded reports (no auth) — own rate limit against scraping.
  app.use(
    "/api/public",
    rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }),
    publicReportRoutes
  );

  // Public programmatic API (Phase 4, Premium) — API-key auth, own rate limit.
  app.use(
    "/api/v1",
    rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: true, legacyHeaders: false }),
    v1Routes
  );

  // 404 + error handler (must be last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
