import { describe, it, expect } from "vitest";
import {
  shouldAlert,
  buildMonitorPayload,
  buildAuditPayload,
  buildTestPayload,
  type MonitorAlert,
} from "../src/modules/notifications/notifications";

describe("shouldAlert", () => {
  it("alerts when a monitor becomes unhealthy", () => {
    expect(shouldAlert("OK", "DOWN")).toBe(true);
    expect(shouldAlert("OK", "WARNING")).toBe(true);
  });

  it("alerts on recovery to OK", () => {
    expect(shouldAlert("DOWN", "OK")).toBe(true);
    expect(shouldAlert("WARNING", "OK")).toBe(true);
  });

  it("stays quiet on no-op, escalation within unhealthy, or first OK", () => {
    expect(shouldAlert("OK", "OK")).toBe(false);
    expect(shouldAlert("DOWN", "WARNING")).toBe(false); // still unhealthy
    expect(shouldAlert("UNKNOWN", "OK")).toBe(false); // first successful check
    expect(shouldAlert("OK", "UNKNOWN")).toBe(false);
  });
});

describe("buildMonitorPayload", () => {
  const alert: MonitorAlert = {
    storeName: "My Shop",
    storeUrl: "https://shop.com",
    monitorType: "SSL",
    state: "DOWN",
    message: "SSL прострочено",
  };

  it("uses `text` for Slack", () => {
    const p = buildMonitorPayload("SLACK", alert) as { text?: string; content?: string };
    expect(p.text).toContain("My Shop");
    expect(p.text).toContain("SSL прострочено");
    expect(p.content).toBeUndefined();
  });

  it("uses `content` for Discord", () => {
    const p = buildMonitorPayload("DISCORD", alert) as { text?: string; content?: string };
    expect(p.content).toContain("My Shop");
    expect(p.text).toBeUndefined();
  });
});

describe("buildAuditPayload", () => {
  it("includes score, counts and the report URL", () => {
    const p = buildAuditPayload("SLACK", {
      storeName: "Shop",
      score: 82,
      grade: "Добре",
      critical: 1,
      warning: 2,
      info: 3,
      reportUrl: "https://app/report/1",
    }) as { text: string };
    expect(p.text).toContain("Shop");
    expect(p.text).toContain("82/100");
    expect(p.text).toContain("https://app/report/1");
  });
});

describe("buildTestPayload", () => {
  it("targets the right field per platform", () => {
    expect((buildTestPayload("SLACK") as { text?: string }).text).toBeTruthy();
    expect((buildTestPayload("DISCORD") as { content?: string }).content).toBeTruthy();
  });
});
