/**
 * API key primitives (Phase 4, Premium). Pure — unit tested.
 * Key format: "sa_live_" + 32 base64url chars. Only the SHA-256 hash is
 * persisted; the full key is returned to the user once at creation.
 */
import crypto from "node:crypto";

export const KEY_PREFIX = "sa_live_";
const PREFIX_DISPLAY_LEN = 12; // "sa_live_AB12"

export interface GeneratedKey {
  key: string; // full secret — show once, never store
  prefix: string; // safe display hint
  keyHash: string; // sha256 hex — stored
}

export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

export function generateApiKey(): GeneratedKey {
  const secret = crypto.randomBytes(24).toString("base64url"); // 32 chars
  const key = `${KEY_PREFIX}${secret}`;
  return { key, prefix: key.slice(0, PREFIX_DISPLAY_LEN), keyHash: hashApiKey(key) };
}

/** Cheap shape check before hitting the DB. */
export function looksLikeApiKey(raw: string): boolean {
  return new RegExp(`^${KEY_PREFIX}[A-Za-z0-9_-]{20,64}$`).test(raw);
}

/** Pull the key from `Authorization: Bearer …` or `X-Api-Key`. */
export function extractApiKey(
  authorization: string | undefined,
  xApiKey: string | string[] | undefined
): string | null {
  if (authorization?.startsWith("Bearer ")) {
    const v = authorization.slice(7).trim();
    if (v) return v;
  }
  if (typeof xApiKey === "string" && xApiKey.trim()) return xApiKey.trim();
  return null;
}
