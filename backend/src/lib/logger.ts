/**
 * Tiny structured logger. Avoids a heavy dependency for the demo while keeping
 * a consistent JSON-ish shape that's easy to grep.
 */
import { isProd } from "../config/env";

type Level = "info" | "warn" | "error" | "debug";

function emit(level: Level, msg: string, meta?: Record<string, unknown>) {
  const time = new Date().toISOString();
  const base = { time, level, msg, ...meta };
  const line = isProd ? JSON.stringify(base) : format(level, time, msg, meta);
  // eslint-disable-next-line no-console
  (level === "error" ? console.error : console.log)(line);
}

function format(
  level: Level,
  time: string,
  msg: string,
  meta?: Record<string, unknown>
): string {
  const tag = level.toUpperCase().padEnd(5);
  const extra = meta && Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `${time} ${tag} ${msg}${extra}`;
}

export const logger = {
  info: (msg: string, meta?: Record<string, unknown>) => emit("info", msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) => emit("warn", msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => emit("error", msg, meta),
  debug: (msg: string, meta?: Record<string, unknown>) =>
    isProd ? undefined : emit("debug", msg, meta),
};
