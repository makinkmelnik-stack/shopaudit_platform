import { describe, it, expect } from "vitest";
import { aggregateIssues, type IssueRow } from "../src/audit-engine/summary";

const row = (type: string, severity: IssueRow["severity"], pageUrl: string): IssueRow => ({
  type,
  severity,
  pageUrl,
});

describe("aggregateIssues", () => {
  const rows: IssueRow[] = [
    row("missing_title", "CRITICAL", "/p1"),
    row("missing_title", "CRITICAL", "/p2"),
    row("image_no_alt", "WARNING", "/p1"),
    row("image_no_alt", "WARNING", "/p2"),
    row("image_no_alt", "WARNING", "/p3"),
    row("missing_og", "INFO", "/p1"),
  ];

  it("groups by type with counts, pages and pct", () => {
    const s = aggregateIssues(rows, 4);
    const title = s.byType.find((t) => t.type === "missing_title")!;
    expect(title.count).toBe(2);
    expect(title.pages).toBe(2);
    expect(title.pctPages).toBe(50);
    expect(title.label).toBe("Відсутній <title>");
  });

  it("sorts severity first, then count desc", () => {
    const s = aggregateIssues(rows, 4);
    expect(s.byType.map((t) => t.type)).toEqual([
      "missing_title",
      "image_no_alt",
      "missing_og",
    ]);
  });

  it("caps samples at 3 distinct pages", () => {
    const many = ["/a", "/b", "/c", "/d", "/e"].map((u) => row("thin_content", "WARNING", u));
    const s = aggregateIssues(many, 5);
    expect(s.byType[0].samples).toHaveLength(3);
  });

  it("lists passed checks (catalog minus present types)", () => {
    const s = aggregateIssues(rows, 4);
    const passedTypes = s.passed.map((p) => p.type);
    expect(passedTypes).toContain("no_https");
    expect(passedTypes).toContain("broken_link");
    expect(passedTypes).not.toContain("missing_title");
  });

  it("ranks top pages by issue count", () => {
    const s = aggregateIssues(rows, 4);
    expect(s.topPages[0]).toEqual({ pageUrl: "/p1", count: 3 });
  });

  it("handles an empty audit", () => {
    const s = aggregateIssues([], 0);
    expect(s.byType).toEqual([]);
    expect(s.topPages).toEqual([]);
    expect(s.passed.length).toBeGreaterThan(10); // full catalog passes
  });
});
