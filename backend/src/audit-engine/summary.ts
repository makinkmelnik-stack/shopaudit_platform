/**
 * Report summary aggregation (per-type grouping, passed checks, top pages).
 * Pure — unit tested. Powers the redesigned report UI (dashboard + public).
 */
import { ISSUE_LABELS, type Severity } from "./types";

const SEVERITY_RANK: Record<Severity, number> = { CRITICAL: 0, WARNING: 1, INFO: 2 };
const SAMPLES_PER_TYPE = 3;
const TOP_PAGES = 5;

export interface IssueRow {
  type: string;
  severity: Severity;
  pageUrl: string;
}

export interface TypeSummary {
  type: string;
  label: string;
  severity: Severity;
  count: number;
  /** Distinct pages affected by this issue type. */
  pages: number;
  /** % of audited pages affected (0..100). */
  pctPages: number;
  samples: string[];
}

export interface AuditSummary {
  byType: TypeSummary[];
  passed: { type: string; label: string }[];
  topPages: { pageUrl: string; count: number }[];
}

export function aggregateIssues(rows: IssueRow[], pagesTotal: number): AuditSummary {
  const byType = new Map<
    string,
    { severity: Severity; count: number; pages: Set<string>; samples: string[] }
  >();
  const byPage = new Map<string, number>();

  for (const row of rows) {
    let entry = byType.get(row.type);
    if (!entry) {
      entry = { severity: row.severity, count: 0, pages: new Set(), samples: [] };
      byType.set(row.type, entry);
    }
    entry.count++;
    if (!entry.pages.has(row.pageUrl) && entry.samples.length < SAMPLES_PER_TYPE) {
      entry.samples.push(row.pageUrl);
    }
    entry.pages.add(row.pageUrl);
    byPage.set(row.pageUrl, (byPage.get(row.pageUrl) ?? 0) + 1);
  }

  const types: TypeSummary[] = [...byType.entries()]
    .map(([type, e]) => ({
      type,
      label: ISSUE_LABELS[type] ?? type,
      severity: e.severity,
      count: e.count,
      pages: e.pages.size,
      pctPages: pagesTotal > 0 ? Math.round((e.pages.size / pagesTotal) * 100) : 0,
      samples: e.samples,
    }))
    .sort(
      (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.count - a.count
    );

  const passed = Object.entries(ISSUE_LABELS)
    .filter(([type]) => !byType.has(type))
    .map(([type, label]) => ({ type, label }));

  const topPages = [...byPage.entries()]
    .map(([pageUrl, count]) => ({ pageUrl, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_PAGES);

  return { byType: types, passed, topPages };
}
