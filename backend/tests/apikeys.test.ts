import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Application } from "express";
import {
  generateApiKey,
  hashApiKey,
  looksLikeApiKey,
  extractApiKey,
  KEY_PREFIX,
} from "../src/modules/apikeys/apikeys";

describe("generateApiKey", () => {
  it("produces a prefixed key with a sha256 hash", () => {
    const g = generateApiKey();
    expect(g.key.startsWith(KEY_PREFIX)).toBe(true);
    expect(g.prefix).toBe(g.key.slice(0, 12));
    expect(g.keyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(g.keyHash).toBe(hashApiKey(g.key));
  });

  it("never repeats", () => {
    expect(generateApiKey().key).not.toBe(generateApiKey().key);
  });
});

describe("looksLikeApiKey", () => {
  it("accepts generated keys and rejects garbage", () => {
    expect(looksLikeApiKey(generateApiKey().key)).toBe(true);
    expect(looksLikeApiKey("sa_live_short")).toBe(false);
    expect(looksLikeApiKey("jwt.token.here")).toBe(false);
    expect(looksLikeApiKey("")).toBe(false);
  });
});

describe("extractApiKey", () => {
  it("prefers the Authorization bearer", () => {
    expect(extractApiKey("Bearer sa_live_abc", "sa_live_xyz")).toBe("sa_live_abc");
  });
  it("falls back to X-Api-Key", () => {
    expect(extractApiKey(undefined, "sa_live_xyz")).toBe("sa_live_xyz");
  });
  it("returns null when nothing usable is present", () => {
    expect(extractApiKey(undefined, undefined)).toBeNull();
    expect(extractApiKey("Basic dXNlcg==", undefined)).toBeNull();
  });
});

// HTTP layer: the v1 API must reject requests before any DB access when the
// key is missing or malformed (shape check fails fast).
describe("v1 API auth", () => {
  let app: Application;

  beforeAll(async () => {
    process.env.DATABASE_URL ||= "postgresql://u:p@localhost:5433/db?schema=public";
    process.env.JWT_SECRET ||= "test_secret_at_least_16_chars_long";
    const mod = await import("../src/app");
    app = mod.createApp();
  });

  it("v1 without a key → 401", async () => {
    const res = await request(app).get("/api/v1/stores");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("v1 with a malformed key → 401", async () => {
    const res = await request(app)
      .get("/api/v1/stores")
      .set("Authorization", "Bearer not-a-real-key");
    expect(res.status).toBe(401);
  });

  it("key management without JWT → 401", async () => {
    const res = await request(app).get("/api/api-keys");
    expect(res.status).toBe(401);
  });
});
