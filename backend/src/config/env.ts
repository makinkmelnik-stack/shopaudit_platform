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
