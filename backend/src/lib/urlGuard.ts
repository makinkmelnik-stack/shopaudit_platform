/**
 * SSRF guard for user-supplied audit targets. The crawler fetches whatever
 * URL it's given, so block private / loopback / link-local hosts to stop the
 * server being used to probe its own network. Disabled in development so
 * local stores remain auditable while testing.
 */
import { AppError } from "../utils/AppError";
import { isProd } from "../config/env";

const BLOCKED_HOSTNAMES = new Set(["localhost", "0.0.0.0", "[::1]", "::1"]);

const PRIVATE_IPV4 =
  /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/;

/** Pure check — true when the hostname targets a private/internal address. */
export function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (PRIVATE_IPV4.test(host)) return true;
  // IPv6 loopback / unique-local / link-local literals.
  if (host.startsWith("[")) {
    const v6 = host.slice(1, -1);
    if (v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80")) {
      return true;
    }
  }
  // Common internal-only TLDs.
  if (host.endsWith(".local") || host.endsWith(".internal")) return true;
  return false;
}

/**
 * Throw when a user-supplied URL must not be fetched by the server.
 * In development everything is allowed (local test shops).
 */
export function assertSafeTargetUrl(rawUrl: string): void {
  if (!isProd) return;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw AppError.badRequest("Невірний URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw AppError.badRequest("Підтримуються лише http/https адреси");
  }
  if (isPrivateHost(parsed.hostname)) {
    throw AppError.badRequest("Цю адресу не можна перевірити (внутрішній хост)");
  }
}
