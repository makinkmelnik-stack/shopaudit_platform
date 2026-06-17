/**
 * Authenticated symmetric encryption for secrets at rest (OAuth refresh tokens).
 * AES-256-GCM with the key from INTEGRATIONS_ENC_KEY (64 hex chars = 32 bytes).
 * Output format: "iv.tag.ciphertext", each part base64url.
 */
import crypto from "node:crypto";
import { env } from "../config/env";

const ALGO = "aes-256-gcm";

/** True when a valid 32-byte key is configured. */
export function encryptionReady(): boolean {
  return /^[0-9a-fA-F]{64}$/.test(env.INTEGRATIONS_ENC_KEY);
}

function key(): Buffer {
  if (!encryptionReady()) {
    throw new Error("INTEGRATIONS_ENC_KEY must be 64 hex chars (32 bytes)");
  }
  return Buffer.from(env.INTEGRATIONS_ENC_KEY, "hex");
}

export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, ct].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(payload: string): string {
  const [ivB, tagB, ctB] = payload.split(".");
  if (!ivB || !tagB || !ctB) throw new Error("Malformed ciphertext");
  const decipher = crypto.createDecipheriv(ALGO, key(), Buffer.from(ivB, "base64url"));
  decipher.setAuthTag(Buffer.from(tagB, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ctB, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
