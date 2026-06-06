import { describe, it, expect } from "vitest";
import { scoreAudit, gradeFor } from "../src/audit-engine/scorer";
import type { Finding } from "../src/audit-engine/types";

function finding(severity: Finding["severity"], pageUrl = "https://x.com"): Finding {
  return { pageUrl, type: "t", severity, message: "m" };
}

describe("gradeFor", () => {
  it("maps score ranges to grades", () => {
    expect(gradeFor(95)).toBe("Відмінно");
    expect(gradeFor(80)).toBe("Добре");
    expect(gradeFor(60)).toBe("Задовільно");
    expect(gradeFor(20)).toBe("Погано");
  });
});

describe("scoreAudit", () => {
  it("returns 100 for a clean site", () => {
    const r = scoreAudit([], 5);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("Відмінно");
    expect(r.criticalCount).toBe(0);
  });

  it("counts findings by severity", () => {
    const findings = [
      finding("CRITICAL"),
      finding("CRITICAL"),
      finding("WARNING"),
      finding("INFO"),
    ];
    const r = scoreAudit(findings, 4);
    expect(r.criticalCount).toBe(2);
    expect(r.warningCount).toBe(1);
    expect(r.infoCount).toBe(1);
  });

  it("penalises critical issues more than info", () => {
    const allCritical = scoreAudit([finding("CRITICAL")], 1);
    const allInfo = scoreAudit([finding("INFO")], 1);
    expect(allCritical.score).toBeLessThan(allInfo.score);
  });

  it("normalises penalty by page count (big sites not over-punished)", () => {
    const findings = Array.from({ length: 10 }, () => finding("WARNING"));
    const smallSite = scoreAudit(findings, 2);
    const bigSite = scoreAudit(findings, 50);
    expect(bigSite.score).toBeGreaterThan(smallSite.score);
  });

  it("clamps score to the 0..100 range", () => {
    const many = Array.from({ length: 200 }, () => finding("CRITICAL"));
    const r = scoreAudit(many, 1);
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("counts distinct pages with issues", () => {
    const findings = [
      finding("WARNING", "https://a.com"),
      finding("INFO", "https://a.com"),
      finding("CRITICAL", "https://b.com"),
    ];
    const r = scoreAudit(findings, 3);
    expect(r.pagesWithIssues).toBe(2);
  });
});
