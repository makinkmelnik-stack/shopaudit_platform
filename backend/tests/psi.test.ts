import { describe, it, expect } from "vitest";
import { parsePsi } from "../src/audit-engine/psi";

const fixture = {
  lighthouseResult: {
    categories: { performance: { score: 0.83 } },
    audits: {
      "largest-contentful-paint": { numericValue: 2450.7 },
      "cumulative-layout-shift": { numericValue: 0.0123 },
      "first-contentful-paint": { numericValue: 1200 },
      "total-blocking-time": { numericValue: 340 },
    },
  },
};

describe("parsePsi", () => {
  it("extracts the score and Core Web Vitals", () => {
    expect(parsePsi(fixture, "mobile")).toEqual({
      strategy: "mobile",
      performanceScore: 83,
      lcpMs: 2451,
      clsScore: 0.012,
      fcpMs: 1200,
      tbtMs: 340,
    });
  });

  it("returns nulls for a malformed payload", () => {
    expect(parsePsi({}, "desktop")).toEqual({
      strategy: "desktop",
      performanceScore: null,
      lcpMs: null,
      clsScore: null,
      fcpMs: null,
      tbtMs: null,
    });
  });
});
