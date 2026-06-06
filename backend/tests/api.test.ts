import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Application } from "express";

/**
 * Smoke tests for the HTTP layer. These exercise routing, validation and the
 * error handler WITHOUT touching the database (health, 404, and validation
 * failures short-circuit before any Prisma call).
 */
let app: Application;

beforeAll(async () => {
  // Ensure required env vars exist so config/env doesn't exit during import.
  process.env.DATABASE_URL ||= "postgresql://u:p@localhost:5433/db?schema=public";
  process.env.JWT_SECRET ||= "test_secret_at_least_16_chars_long";
  const mod = await import("../src/app");
  app = mod.createApp();
});

describe("API smoke", () => {
  it("GET /api/health → 200 ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("unknown route → 404 with error envelope", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("register with invalid body → 400 validation", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
  });

  it("protected route without token → 401", async () => {
    const res = await request(app).get("/api/stores");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("admin route without token → 401", async () => {
    const res = await request(app).get("/api/admin/users");
    expect(res.status).toBe(401);
  });
});
