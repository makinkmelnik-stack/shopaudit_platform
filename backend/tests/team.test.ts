import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Application } from "express";
import {
  canMutate,
  isReadOnlyMethod,
  normalizeEmail,
  inviteMatchesEmail,
} from "../src/modules/team/team";

describe("team role permissions", () => {
  it("EDITOR can mutate, VIEWER cannot", () => {
    expect(canMutate("EDITOR")).toBe(true);
    expect(canMutate("VIEWER")).toBe(false);
  });

  it("read-only methods are GET/HEAD/OPTIONS", () => {
    expect(isReadOnlyMethod("GET")).toBe(true);
    expect(isReadOnlyMethod("get")).toBe(true);
    expect(isReadOnlyMethod("HEAD")).toBe(true);
    expect(isReadOnlyMethod("OPTIONS")).toBe(true);
    expect(isReadOnlyMethod("POST")).toBe(false);
    expect(isReadOnlyMethod("PATCH")).toBe(false);
    expect(isReadOnlyMethod("DELETE")).toBe(false);
  });
});

describe("invite email matching", () => {
  it("normalises case and whitespace", () => {
    expect(normalizeEmail("  USER@Mail.COM ")).toBe("user@mail.com");
    expect(inviteMatchesEmail("User@Mail.com", "user@mail.COM")).toBe(true);
    expect(inviteMatchesEmail("a@b.com", "c@d.com")).toBe(false);
  });
});

describe("team API auth", () => {
  let app: Application;

  beforeAll(async () => {
    process.env.DATABASE_URL ||= "postgresql://u:p@localhost:5433/db?schema=public";
    process.env.JWT_SECRET ||= "test_secret_at_least_16_chars_long";
    const mod = await import("../src/app");
    app = mod.createApp();
  });

  it("team endpoints require auth", async () => {
    expect((await request(app).get("/api/team")).status).toBe(401);
    expect((await request(app).get("/api/team/memberships")).status).toBe(401);
  });

  it("workspace header without auth is still rejected", async () => {
    const res = await request(app)
      .get("/api/stores")
      .set("X-Workspace", "someowner123");
    expect(res.status).toBe(401);
  });
});
