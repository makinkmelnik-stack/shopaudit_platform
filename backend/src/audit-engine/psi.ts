/**
 * Google PageSpeed Insights (Phase 3, Standard+). `parsePsi` is a pure reducer
 * over the PSI v5 response (unit-tested with a fixture); `fetchPsi` calls the
 * API. An optional PAGESPEED_API_KEY raises the quota but isn't required.
 */
import axios from "axios";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export type PsiStrategy = "mobile" | "desktop";

export interface PsiResult {
  strategy: PsiStrategy;
  performanceScore: number | null; // 0..100
  lcpMs: number | null; // Largest Contentful Paint
  clsScore: number | null; // Cumulative Layout Shift
  fcpMs: number | null; // First Contentful Paint
  tbtMs: number | null; // Total Blocking Time
}

function auditMs(audits: Record<string, { numericValue?: number }>, id: string): number | null {
  const v = audits?.[id]?.numericValue;
  return typeof v === "number" ? Math.round(v) : null;
}

/** Reduce a PSI v5 payload to the lab metrics we surface. */
export function parsePsi(payload: unknown, strategy: PsiStrategy): PsiResult {
  const lh = (payload as { lighthouseResult?: Record<string, unknown> })?.lighthouseResult;
  const score = (lh?.categories as { performance?: { score?: number } })?.performance?.score;
  const audits = (lh?.audits ?? {}) as Record<string, { numericValue?: number }>;

  const cls = audits["cumulative-layout-shift"]?.numericValue;

  return {
    strategy,
    performanceScore: typeof score === "number" ? Math.round(score * 100) : null,
    lcpMs: auditMs(audits, "largest-contentful-paint"),
    clsScore: typeof cls === "number" ? Math.round(cls * 1000) / 1000 : null,
    fcpMs: auditMs(audits, "first-contentful-paint"),
    tbtMs: auditMs(audits, "total-blocking-time"),
  };
}

export async function fetchPsi(
  url: string,
  strategy: PsiStrategy = "mobile"
): Promise<PsiResult> {
  const params = new URLSearchParams({ url, strategy, category: "performance" });
  if (env.PAGESPEED_API_KEY) params.set("key", env.PAGESPEED_API_KEY);

  const resp = await axios.get(
    `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`,
    { timeout: 60_000, validateStatus: () => true }
  );
  if (resp.status !== 200) {
    const reason =
      (resp.data as { error?: { message?: string } })?.error?.message ??
      `статус ${resp.status}`;
    throw AppError.badRequest(`PageSpeed API недоступний: ${reason}`);
  }
  return parsePsi(resp.data, strategy);
}
