/**
 * Turns a flat list of findings into an aggregate score + grade.
 */
import type { AuditResult, Finding } from "./types";

// Penalty weights per severity (subtracted from 100).
const WEIGHTS = { CRITICAL: 8, WARNING: 3, INFO: 1 } as const;

export function gradeFor(score: number): string {
  if (score >= 90) return "Відмінно";
  if (score >= 75) return "Добре";
  if (score >= 50) return "Задовільно";
  return "Погано";
}

export function scoreAudit(
  findings: Finding[],
  pagesTotal: number
): AuditResult {
  let critical = 0;
  let warning = 0;
  let info = 0;

  for (const f of findings) {
    if (f.severity === "CRITICAL") critical++;
    else if (f.severity === "WARNING") warning++;
    else info++;
  }

  const rawPenalty =
    critical * WEIGHTS.CRITICAL +
    warning * WEIGHTS.WARNING +
    info * WEIGHTS.INFO;

  // Normalise penalty by page count so big sites aren't unfairly crushed.
  const perPagePenalty = pagesTotal > 0 ? rawPenalty / pagesTotal : rawPenalty;
  const score = Math.max(0, Math.min(100, Math.round(100 - perPagePenalty)));

  const pagesWithIssues = new Set(
    findings.map((f) => f.pageUrl)
  ).size;

  return {
    pagesTotal,
    pagesWithIssues,
    findings,
    criticalCount: critical,
    warningCount: warning,
    infoCount: info,
    score,
    grade: gradeFor(score),
  };
}
