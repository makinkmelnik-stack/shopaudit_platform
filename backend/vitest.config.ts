import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    globals: true,
    // API tests that need the DB read DATABASE_URL from the env; unit tests
    // (audit-engine, scorer) run without any infrastructure.
    testTimeout: 20000,
  },
});
