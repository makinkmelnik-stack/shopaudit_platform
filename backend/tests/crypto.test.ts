import { describe, it, expect, beforeAll } from "vitest";

let enc: typeof import("../src/lib/crypto");

beforeAll(async () => {
  process.env.DATABASE_URL ||= "postgresql://u:p@localhost:5433/db?schema=public";
  process.env.JWT_SECRET ||= "test_secret_at_least_16_chars_long";
  process.env.INTEGRATIONS_ENC_KEY = "a".repeat(64); // 32-byte hex key
  enc = await import("../src/lib/crypto");
});

describe("crypto (AES-256-GCM)", () => {
  it("reports readiness with a valid key", () => {
    expect(enc.encryptionReady()).toBe(true);
  });

  it("round-trips a secret without leaking plaintext", () => {
    const secret = "1//refresh-token-abc123";
    const ct = enc.encrypt(secret);
    expect(ct).not.toContain("refresh-token");
    expect(ct.split(".")).toHaveLength(3);
    expect(enc.decrypt(ct)).toBe(secret);
  });

  it("produces a different ciphertext each time (random IV)", () => {
    expect(enc.encrypt("x")).not.toBe(enc.encrypt("x"));
  });

  it("rejects tampered ciphertext", () => {
    const ct = enc.encrypt("secret");
    const [iv, tag, body] = ct.split(".");
    const tampered = `${iv}.${tag}.${body.slice(0, -2)}AA`;
    expect(() => enc.decrypt(tampered)).toThrow();
  });
});
