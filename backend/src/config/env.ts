/**
 * Centralised, validated environment configuration.
 * Importing this module fails fast (process exit) if required vars are missing.
 */
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),

  DATABASE_URL: z.string().url(),

  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 chars"),
  JWT_EXPIRES_IN: z.string().default("7d"),

  TELEGRAM_BOT_TOKEN: z.string().optional().default(""),

  AUDIT_MAX_PAGES: z.coerce.number().int().positive().default(40),
  AUDIT_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  AUDIT_CONCURRENCY: z.coerce.number().int().positive().default(5),
  // Image-size check (Phase 3): flag images heavier than this; cap total HEADs.
  AUDIT_MAX_IMAGE_BYTES: z.coerce.number().int().positive().default(2_000_000),
  AUDIT_IMAGE_SAMPLE: z.coerce.number().int().positive().default(24),

  // Google PageSpeed Insights (Phase 3) — optional key raises the quota.
  PAGESPEED_API_KEY: z.string().optional().default(""),

  // Public base URL of the frontend (post-OAuth redirect target).
  APP_URL: z.string().url().default("http://localhost:3000"),

  // Google OAuth (Phase 3) — GA4 + Search Console overlay. Empty = disabled.
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  GOOGLE_REDIRECT_URI: z
    .string()
    .optional()
    .default("http://localhost:4000/api/integrations/google/callback"),
  // 64 hex chars (32 bytes) for AES-256-GCM token encryption at rest.
  INTEGRATIONS_ENC_KEY: z.string().optional().default(""),

  // Phase 2 — monitoring scheduler
  MONITORING_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  MONITOR_TICK_MS: z.coerce.number().int().positive().default(60_000),
  MONITOR_CONCURRENCY: z.coerce.number().int().positive().default(4),
  MONITOR_SSL_WARN_DAYS: z.coerce.number().int().positive().default(21),
  MONITOR_DOMAIN_WARN_DAYS: z.coerce.number().int().positive().default(30),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error(
    "❌ Invalid environment configuration:\n",
    parsed.error.flatten().fieldErrors
  );
  process.exit(1);
}

export const env = parsed.data;

export const isProd = env.NODE_ENV === "production";
export const isDev = env.NODE_ENV === "development";

/** Parsed CORS origins as an array. */
export const corsOrigins = env.CORS_ORIGIN.split(",").map((o) => o.trim());
