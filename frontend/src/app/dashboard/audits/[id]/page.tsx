"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch, ApiError, authHeaders } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  roleToPlanId,
  planHasChangeDetection,
  planHasPageSpeed,
  planHasWhiteLabel,
} from "@/lib/plans";
import {
  formatDate,
  scoreColor,
  CHANGE_KIND_META,
  SEVERITY_META,
  STATUS_META,
} from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Pagination } from "@/components/ui/Pagination";
import { PageLoader, Spinner } from "@/components/ui/Spinner";
import {
  ScoreTrend,
  StatTiles,
  SEVERITY_SECTIONS,
  TypeRow,
  PassedChecks,
  TopPages,
} from "@/components/report/ReportSections";
import { buildActionPlan, buildQuickWins, buildVerdict, reportCode } from "@/lib/report";
import type { Audit, AuditSummary, Issue, PageChange, Paginated, PsiResult } from "@/types/api";

// ── Severity filter options ───────────────────────────────────────────────────

const SEV_OPTIONS = [
  { value: "", label: "Усі типи" },
  { value: "CRITICAL", label: "Критичні" },
  { value: "WARNING", label: "Попередження" },
  { value: "INFO", label: "Інформаційні" },
];

// ── Score helpers ─────────────────────────────────────────────────────────────

function scoreRingBorder(score: number | null): string {
  if (score == null) return "border-line";
  if (score >= 80) return "border-emerald-500";
  if (score >= 50) return "border-amber-500";
  return "border-red-500";
}

function scoreVerdict(score: number | null): { text: string; cls: string } | null {
  if (score == null) return null;
  if (score >= 80) return { text: "Добре", cls: "text-emerald-600 dark:text-emerald-400" };
  if (score >= 50) return { text: "Задовільно", cls: "text-amber-500 dark:text-amber-400" };
  return { text: "Критично", cls: "text-red-500 dark:text-red-400" };
}

function cwvStatus(
  metric: "lcp" | "cls" | "fcp" | "tbt",
  value: number
): "good" | "warn" | "poor" {
  const thresholds: Record<string, [number, number]> = {
    lcp: [2500, 4000],
    cls: [0.1, 0.25],
    fcp: [1800, 3000],
    tbt: [200, 600],
  };
  const [good, poor] = thresholds[metric];
  if (value <= good) return "good";
  if (value <= poor) return "warn";
  return "poor";
}

// ── Animated SVG score ring ───────────────────────────────────────────────────

const RING_R = 50;
const RING_CIRC = 2 * Math.PI * RING_R;

const ringColor = (score: number | null) => {
  if (score == null) return "#32322C";
  if (score >= 80) return "#10b981";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
};

function ScoreRingSvg({
  score,
  displayScore,
  inProgress,
}: {
  score: number | null;
  displayScore: number | null;
  inProgress: boolean;
}) {
  const pct = score != null && !inProgress ? score / 100 : 0;
  const [offset, setOffset] = useState(RING_CIRC);

  useEffect(() => {
    let id: ReturnType<typeof requestAnimationFrame>;
    const t = requestAnimationFrame(() => {
      id = requestAnimationFrame(() =>
        setOffset(RING_CIRC * (1 - pct))
      );
    });
    return () => { cancelAnimationFrame(t); cancelAnimationFrame(id); };
  }, [pct]);

  return (
    <div className="relative flex h-28 w-28 flex-none items-center justify-center">
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 h-full w-full -rotate-90"
        aria-hidden="true"
      >
        {/* Track */}
        <circle
          cx="60" cy="60" r={RING_R}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-line"
        />
        {/* Fill */}
        <circle
          cx="60" cy="60" r={RING_R}
          fill="none"
          stroke={inProgress ? "transparent" : ringColor(score)}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={RING_CIRC}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(.2,.7,.3,1)" }}
        />
      </svg>
      <div className="relative text-center">
        {inProgress ? (
          <Spinner className="h-7 w-7" />
        ) : (
          <>
            <span
              className={`block text-3xl font-extrabold leading-none ${scoreColor(score)}`}
            >
              {displayScore ?? "—"}
            </span>
            <span className="text-xs text-muted">/100</span>
          </>
        )}
      </div>
    </div>
  );
}

// ── Progressive Reveal accordion section ─────────────────────────────────────

function Section({
  title,
  subtitle,
  count,
  accent,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  count?: number;
  accent?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-line ${
        accent ? `border-l-4 ${accent}` : ""
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between bg-card px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        aria-expanded={open}
      >
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-lg font-extrabold">{title}</span>
          {count !== undefined && (
            <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
              {count}
            </span>
          )}
          {subtitle && <span className="text-xs text-muted">{subtitle}</span>}
        </div>
        <span
          className={`flex-none text-sm text-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>
      <div
        className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200 motion-safe:ease-in-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-line bg-surface">{children}</div>
        </div>
      </div>
    </div>
  );
}

// ── Sticky report sub-navigation ─────────────────────────────────────────────

const SUB_NAV_ITEMS = [
  { label: "Огляд", id: "overview-section" },
  { label: "Проблеми", id: "issues-section" },
  { label: "Дії", id: "actions-section" },
  { label: "Швидкість", id: "speed-section" },
  { label: "Поширити", id: "share-section" },
] as const;

function SubNav() {
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const ids = SUB_NAV_ITEMS.map((i) => i.id);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActive(e.target.id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  return (
    <div className="sticky top-0 z-30 -mx-4 border-b border-line bg-card/95 backdrop-blur-sm lg:-mx-6">
      <nav className="flex overflow-x-auto" aria-label="Навігація по звіту">
        {SUB_NAV_ITEMS.map(({ label, id }) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={(e) => handleNavClick(e, id)}
            className={`flex-none whitespace-nowrap px-4 py-3 text-sm font-semibold transition-colors ${
              active === id
                ? "border-b-2 border-brand-500 text-ink"
                : "border-b-2 border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  );
}

// ── Hero Verdict + Quick Wins (merged) ────────────────────────────────────────

function HeroVerdict({
  audit,
  summary,
}: {
  audit: Audit;
  summary: AuditSummary | null;
}) {
  const verdictText = buildVerdict(audit, summary);
  const sepIdx = verdictText.indexOf(". ");
  const heroSentence = sepIdx >= 0 ? verdictText.slice(0, sepIdx + 1) : verdictText;
  const wins = summary ? buildQuickWins(summary.byType) : [];

  return (
    <div className="card border-l-4 border-l-brand-600 p-5">
      <p className="text-lg font-extrabold leading-snug">{heroSentence}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {audit.criticalCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600 dark:bg-red-500/15 dark:text-red-400">
            🔴 {audit.criticalCount} критичних
          </span>
        )}
        {audit.pagesWithIssues > 0 && audit.pagesTotal > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            📄 {Math.round((audit.pagesWithIssues / audit.pagesTotal) * 100)}% сторінок з проблемами
          </span>
        )}
        {summary && (
          <ScoreTrend score={audit.score} previousScore={summary.previousScore} />
        )}
      </div>

      {wins.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <div className="mb-2.5 flex flex-wrap items-baseline gap-2">
            <span aria-hidden="true">⚡</span>
            <h3 className="text-sm font-extrabold">Виправте зараз</h3>
            <span className="text-xs text-muted">
              {wins.length === 1
                ? "1 дія з мінімальними зусиллями"
                : `${wins.length} дії з мінімальними зусиллями`}
            </span>
          </div>
          <ol className="space-y-3">
            {wins.map((w, i) => (
              <li key={i} className="flex gap-3">
                <span
                  className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-brand-500 text-xs font-extrabold text-on-lime"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{w.action}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{w.advice}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AuditDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [progressKey, setProgressKey] = useState(0);
  const [displayScore, setDisplayScore] = useState<number | null>(null);

  async function downloadPdf() {
    if (!audit) return;
    setPdfBusy(true);
    try {
      const res = await fetch(`/api/audits/${audit.id}/pdf`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-${reportCode(audit.createdAt)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Не вдалося згенерувати PDF — спробуйте ще раз");
    } finally {
      setPdfBusy(false);
    }
  }

  const loadAudit = useCallback(async () => {
    const { audit } = await apiFetch<{ audit: Audit }>(`/audits/${id}`);
    setAudit(audit);
    setLoading(false);
    return audit;
  }, [id]);

  useEffect(() => {
    if (audit?.status === "COMPLETED") {
      setSummaryLoading(true);
      apiFetch<AuditSummary>(`/audits/${id}/summary`)
        .then(setSummary)
        .catch(() => setSummary(null))
        .finally(() => setSummaryLoading(false));
    }
  }, [audit?.status, id]);

  useEffect(() => {
    if (!id || audit?.status !== "COMPLETED") return;
    apiFetch<Paginated<Issue>>(`/audits/${id}/issues`, { params: { pageSize: 1000 } })
      .then((r) => setResolvedCount(r.data.filter((i) => i.status !== "OPEN").length))
      .catch(() => {});
  }, [id, audit?.status, progressKey]);

  // Score ring count-up animation
  useEffect(() => {
    const score = audit?.score;
    const status = audit?.status;
    if (score == null || status === "PENDING" || status === "RUNNING") {
      setDisplayScore(null);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayScore(score);
      return;
    }
    const steps = 30;
    const interval = 700 / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      setDisplayScore(Math.min(Math.round((score / steps) * step), score));
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, [audit?.score, audit?.status]);

  // Dynamic page title
  useEffect(() => {
    if (audit?.store?.name && audit.score != null) {
      document.title = `${audit.store.name} — ${audit.score}/100 | SellFix`;
    }
    return () => {
      document.title = "SellFix — Аудит e-commerce магазинів";
    };
  }, [audit?.store?.name, audit?.score]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const tick = async () => {
      const a = await loadAudit();
      if (active && (a.status === "PENDING" || a.status === "RUNNING")) {
        timer = setTimeout(tick, 2500);
      }
    };
    void tick();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadAudit]);

  if (loading) return <PageLoader />;
  if (!audit) return null;

  const inProgress = audit.status === "PENDING" || audit.status === "RUNNING";

  return (
    <>
      {/* Sticky report sub-nav (completed audits only) */}
      {audit.status === "COMPLETED" && !inProgress && <SubNav />}

      {/* pb-20 on mobile reserves space for the sticky bottom bar */}
      <div className={`space-y-6 ${audit.status === "COMPLETED" ? "pb-20 lg:pb-0" : ""}`}>

      {/* ── Header card ── */}
      <div id="overview-section" className="card scroll-mt-16 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-muted">Звіт аудиту</p>
            <h1 className="text-3xl font-extrabold">{audit.store?.name}</h1>
            <a
              href={audit.store?.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-brand-600 hover:underline"
            >
              {audit.store?.url}
            </a>
            <p className="mt-1 text-xs text-muted">
              {formatDate(audit.createdAt)}
              {summary?.previousAt && (
                <> · Попередній: {formatDate(summary.previousAt)}</>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {audit.status === "COMPLETED" && (
              <div className="flex items-center gap-2">
                {/* Primary CTA: scroll to issues */}
                {audit.criticalCount > 0 ? (
                  <a
                    href="#issues-section"
                    className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
                  >
                    🔴 Критичні ({audit.criticalCount})
                  </a>
                ) : audit.issuesCount > 0 ? (
                  <a
                    href="#issues-section"
                    className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
                  >
                    Переглянути проблеми ({audit.issuesCount})
                  </a>
                ) : (
                  <Link
                    href="/dashboard/stores"
                    className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
                  >
                    🔄 Новий аудит
                  </Link>
                )}
                {/* PDF → secondary */}
                <Button
                  variant="soft"
                  className="h-10"
                  onClick={downloadPdf}
                  loading={pdfBusy}
                  aria-label="Завантажити звіт PDF"
                >
                  ⤓ PDF
                </Button>
              </div>
            )}
            {/* Status badge only for non-completed states */}
            {audit.status !== "COMPLETED" && (
              <Badge className={STATUS_META[audit.status]?.color}>
                {STATUS_META[audit.status]?.label}
              </Badge>
            )}

            {/* Score ring */}
            <div className="flex flex-col items-center gap-1">
              <ScoreRingSvg
                score={audit.score}
                displayScore={displayScore}
                inProgress={inProgress}
              />
              {!inProgress && (
                <>
                  <p className="text-xs font-semibold text-muted">Стан каталогу</p>
                  {scoreVerdict(audit.score) && (
                    <p className={`text-xs font-extrabold ${scoreVerdict(audit.score)!.cls}`}>
                      {scoreVerdict(audit.score)!.text}
                    </p>
                  )}
                  <p className="text-center text-xs text-muted opacity-60">0–49 · 50–79 · 80+</p>
                </>
              )}
            </div>
          </div>
        </div>

        {!inProgress && summary && (
          <div className="mt-2">
            <ScoreTrend score={audit.score} previousScore={summary.previousScore} />
          </div>
        )}

        {audit.status === "FAILED" && audit.errorMessage && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
            {audit.errorMessage}
          </div>
        )}

        {!inProgress && audit.status === "COMPLETED" && (
          <div className="mt-5">
            <StatTiles
              pagesTotal={audit.pagesTotal}
              pagesWithIssues={audit.pagesWithIssues}
              issuesCount={audit.issuesCount}
              criticalCount={audit.criticalCount}
            />
            {audit.issuesCount > 0 && (
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-muted">Виправлено проблем</span>
                  <span className="font-bold text-ink">
                    {resolvedCount} з {audit.issuesCount}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all duration-500"
                    style={{
                      width: `${Math.round((resolvedCount / audit.issuesCount) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Score history sparkline */}
        {!inProgress && audit.status === "COMPLETED" && (
          <ScoreHistorySparkline
            storeId={audit.storeId}
            currentAuditId={audit.id}
          />
        )}
      </div>

      {/* ── Hero: verdict + fact chips + quick wins ── */}
      {!inProgress && audit.status === "COMPLETED" && (
        <HeroVerdict audit={audit} summary={summary} />
      )}

      {inProgress ? (
        <div className="card flex items-center gap-3 p-6">
          <Spinner />
          <p className="text-sm font-medium text-muted">
            Аудит виконується… сторінка оновиться автоматично.
          </p>
        </div>
      ) : (
        audit.status === "COMPLETED" && (
          <>
            {/* Graceful degradation while summary loads */}
            {summaryLoading && !summary && (
              <div className="card flex items-center gap-3 p-6">
                <Spinner />
                <p className="text-sm font-medium text-muted">
                  Завантажуємо аналіз звіту…
                </p>
              </div>
            )}

            {/* ── How to read the report (collapsed by default) ── */}
            <Section title="Як читати звіт" defaultOpen={false}>
              <div className="px-5 py-4">
                <div className="grid gap-2 text-xs text-muted sm:grid-cols-3">
                  <p>
                    <b className="text-red-600 dark:text-red-400">Критичні</b> — блокують продажі
                    чи індексацію, виправляти першими.
                  </p>
                  <p>
                    <b className="text-amber-600 dark:text-amber-400">Попередження</b> —
                    недоотриманий трафік і конверсія.
                  </p>
                  <p>
                    <b className="text-blue-600 dark:text-blue-400">Інформаційні</b> — точки
                    росту, не терміново.
                  </p>
                </div>
                <p className="mt-2 text-xs text-muted">
                  Здоров'я каталогу — зважена оцінка 0–100 (критичні проблеми важать більше за
                  інформаційні). Динаміка рахується відносно попереднього аудиту.
                </p>
              </div>
            </Section>

            {/* ── Severity accordions ── */}
            <div id="issues-section" className="scroll-mt-16">
            {summary &&
              SEVERITY_SECTIONS.map((sec) => {
                const items = summary.byType.filter(
                  (t) => t.severity === sec.severity
                );
                if (items.length === 0) return null;
                return (
                  <Section
                    key={sec.severity}
                    title={sec.title}
                    subtitle={sec.subtitle}
                    count={items.length}
                    accent={sec.accent}
                    defaultOpen={sec.severity === "CRITICAL"}
                  >
                    <div className="px-5 pt-4">
                      {items.map((t) => (
                        <TypeRow
                          key={t.type}
                          item={t}
                          pagesTotal={audit.pagesTotal}
                          dot={sec.dot}
                        />
                      ))}
                    </div>
                  </Section>
                );
              })}

            </div>{/* end #issues-section */}

            {/* ── Action plan — always visible */}
            {summary && summary.byType.length > 0 && (
              <div id="actions-section" className="card scroll-mt-16 p-5">
                <h3 className="mb-4 text-lg font-extrabold">Пріоритетний план дій</h3>
                <ol className="space-y-4">
                  {buildActionPlan(summary.byType).map((a, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand-500 text-sm font-extrabold text-on-lime">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{a.action}</p>
                        <p className="mt-0.5 text-sm text-muted">{a.advice}</p>
                        <p className="mt-1 text-xs font-semibold text-muted">
                          {a.timeEstimate && (
                            <>
                              <b className="text-ink">{a.timeEstimate}</b>
                              {" · "}
                            </>
                          )}
                          Зусилля: <b className="text-ink">{a.effort}</b> · Вплив:{" "}
                          <b className="text-brand-600">{a.impact}</b>
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* ── Detailed analysis ── always visible */}
            {summary && (summary.topPages.length > 0 || summary.passed.length > 0) && (
              <div
                className={`grid gap-4 ${
                  summary.topPages.length > 0 && summary.passed.length > 0
                    ? "lg:grid-cols-2"
                    : ""
                }`}
              >
                <TopPages topPages={summary.topPages} />
                <PassedChecks passed={summary.passed} />
              </div>
            )}

            {/* ── All issues accordion ── */}
            <Section title="Знайдені проблеми" count={audit.issuesCount} defaultOpen>
              <IssuesPanel
                auditId={audit.id}
                onUpdate={() => setProgressKey((k) => k + 1)}
              />
            </Section>
            <ReAuditCta />

            {/* ── PageSpeed — always visible */}
            <div id="speed-section" className="scroll-mt-16">
              <PageSpeedSection url={audit.store?.url} />
            </div>

            {/* ── Share + Changes — always visible */}
            <div id="share-section" className="grid scroll-mt-16 gap-4 lg:grid-cols-2">
              <ShareDeliveryPanel
                auditId={audit.id}
                initialToken={audit.shareToken ?? null}
              />
              <SidebarChangesPanel
                auditId={audit.id}
                changesCount={audit.changesCount}
              />
            </div>

            <ReAuditCta />
          </>
        )
      )}

      {/* Mobile sticky bottom bar */}
      {audit.status === "COMPLETED" && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-line bg-card/95 px-4 py-2.5 backdrop-blur-sm lg:hidden">
          <Button
            onClick={downloadPdf}
            loading={pdfBusy}
            variant="soft"
            className="h-11 flex-1 text-sm"
          >
            ⤓ Скачати PDF
          </Button>
          <Link
            href="/dashboard/stores"
            className="flex h-11 flex-1 items-center justify-center rounded-xl border border-line bg-surface text-sm font-bold text-ink"
          >
            🔄 Новий аудит
          </Link>
        </div>
      )}
      </div>
    </>
  );
}

// ── Score history sparkline ───────────────────────────────────────────────────

function ScoreHistorySparkline({
  storeId,
  currentAuditId,
}: {
  storeId: string;
  currentAuditId: string;
}) {
  const [pts, setPts] = useState<{ score: number; id: string }[]>([]);

  useEffect(() => {
    apiFetch<Paginated<Audit>>("/audits", {
      params: { storeId, status: "COMPLETED", pageSize: 8 },
    })
      .then((res) => {
        const sorted = [...res.data]
          .filter((a) => a.score != null)
          .sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          )
          .map((a) => ({ score: a.score as number, id: a.id }));
        setPts(sorted);
      })
      .catch(() => {});
  }, [storeId]);

  if (pts.length < 2) return null;

  const W = 300;
  const H = 44;
  const PAD = 6;
  const rx = (i: number) =>
    PAD + (i / (pts.length - 1)) * (W - PAD * 2);
  const ry = (s: number) =>
    H - PAD - (s / 100) * (H - PAD * 2);

  const linePath = pts
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${rx(i).toFixed(1)},${ry(p.score).toFixed(1)}`
    )
    .join(" ");

  const areaPath =
    linePath +
    ` L${rx(pts.length - 1).toFixed(1)},${H} L${rx(0).toFixed(1)},${H} Z`;

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="mb-2 text-xs font-semibold text-muted">Динаміка оцінки</p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ height: 44 }}
        aria-hidden="true"
      >
        <path d={areaPath} fill="#CBFF47" fillOpacity="0.08" stroke="none" />
        <path
          d={linePath}
          fill="none"
          stroke="#CBFF47"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {pts.map((p, i) =>
          p.id === currentAuditId ? (
            <circle
              key={p.id}
              cx={rx(i).toFixed(1)}
              cy={ry(p.score).toFixed(1)}
              r={4}
              fill="#CBFF47"
            />
          ) : (
            <circle
              key={p.id}
              cx={rx(i).toFixed(1)}
              cy={ry(p.score).toFixed(1)}
              r={2.5}
              fill="#858580"
            />
          )
        )}
      </svg>
    </div>
  );
}

// ── Re-audit CTA ──────────────────────────────────────────────────────────────

function ReAuditCta() {
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold">Виправили деякі проблеми?</p>
          <p className="mt-0.5 text-xs text-muted">
            Запустіть новий аудит щоб перевірити результат і побачити прогрес
          </p>
        </div>
        <Link
          href="/dashboard/stores"
          className="btn-primary inline-flex h-10 items-center gap-2 px-5 text-sm"
        >
          🔄 Запустити аудит знову →
        </Link>
      </div>
    </div>
  );
}

// ── Share + Telegram combined panel ──────────────────────────────────────────

function ShareDeliveryPanel({
  auditId,
  initialToken,
}: {
  auditId: string;
  initialToken: string | null;
}) {
  const [tab, setTab] = useState<"telegram" | "link">("telegram");

  // Share state
  const { user } = useAuth();
  const hasWhiteLabel = user ? planHasWhiteLabel(roleToPlanId(user.role)) : false;
  const [token, setToken] = useState<string | null>(initialToken);
  const [shareBusy, setShareBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  // Telegram state
  const [contact, setContact] = useState("");
  const [tgStatus, setTgStatus] = useState<
    "idle" | "sending" | "sent" | "pending" | "error"
  >("idle");
  const [tgMessage, setTgMessage] = useState("");

  const shareUrl =
    token && typeof window !== "undefined"
      ? `${window.location.origin}/r/${token}`
      : null;

  async function createShare() {
    setShareBusy(true);
    setShareError(null);
    try {
      const res = await apiFetch<{ shareToken: string }>(
        `/branding/share/${auditId}`,
        { method: "POST" }
      );
      setToken(res.shareToken);
    } catch (e) {
      setShareError(e instanceof ApiError ? e.message : "Помилка");
    } finally {
      setShareBusy(false);
    }
  }

  async function revokeShare() {
    if (!confirm("Відкликати публічне посилання? Воно перестане відкриватися."))
      return;
    setShareBusy(true);
    try {
      await apiFetch(`/branding/share/${auditId}`, { method: "DELETE" });
      setToken(null);
      setCopied(false);
    } finally {
      setShareBusy(false);
    }
  }

  async function copyLink() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl).catch(() => undefined);
    setCopied(true);
  }

  async function sendTelegram() {
    if (!contact.trim()) return;
    setTgStatus("sending");
    setTgMessage("");
    try {
      const res = await apiFetch<{ status: string; instruction?: string }>(
        "/telegram/send",
        { method: "POST", body: { auditId, contact: contact.trim() } }
      );
      if (res.status === "SENT") {
        setTgStatus("sent");
        setTgMessage("Звіт надіслано у Telegram ✓");
      } else {
        setTgStatus("pending");
        setTgMessage(res.instruction || "Звіт у черзі на відправку");
      }
    } catch (e) {
      setTgStatus("error");
      setTgMessage(e instanceof ApiError ? e.message : "Помилка відправки");
    }
  }

  return (
    <div className="card p-5">
      <h3 className="mb-3 text-lg font-extrabold">Поділитися звітом</h3>

      {/* Tab switcher */}
      <div className="mb-4 flex gap-1 rounded-xl bg-surface p-1">
        <button
          onClick={() => setTab("telegram")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
            tab === "telegram"
              ? "bg-card text-ink shadow-soft"
              : "text-muted hover:text-ink"
          }`}
        >
          ✈ Telegram
        </button>
        <button
          onClick={() => setTab("link")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
            tab === "link"
              ? "bg-card text-ink shadow-soft"
              : "text-muted hover:text-ink"
          }`}
        >
          🔗 Посилання
        </button>
      </div>

      {/* Telegram tab */}
      {tab === "telegram" && (
        <div>
          <p className="mb-2 text-xs text-muted">
            Вкажіть нікнейм або номер телефону
          </p>
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendTelegram()}
            placeholder="@username або +380XXXXXXXXX"
            className="input-base h-11"
          />
          <Button
            onClick={sendTelegram}
            loading={tgStatus === "sending"}
            className="mt-3 w-full"
          >
            Надіслати звіт
          </Button>
          {tgMessage && (
            <p
              className={`mt-2 text-xs font-medium ${
                tgStatus === "error"
                  ? "text-red-500"
                  : tgStatus === "sent"
                  ? "text-emerald-600"
                  : "text-amber-600"
              }`}
            >
              {tgMessage}
            </p>
          )}
        </div>
      )}

      {/* Link tab */}
      {tab === "link" && (
        <div>
          {!hasWhiteLabel ? (
            <>
              <p className="mb-3 text-xs text-muted">
                Брендоване посилання для клієнта — доступно у тарифі Agency.
              </p>
              <Link
                href="/dashboard/billing"
                className="btn-soft inline-flex h-9 w-full items-center justify-center text-sm"
              >
                Переглянути тарифи →
              </Link>
            </>
          ) : !token ? (
            <>
              <p className="mb-3 text-xs text-muted">
                Брендоване посилання — клієнт відкриє без входу в систему.
              </p>
              <Button
                onClick={createShare}
                loading={shareBusy}
                variant="soft"
                className="h-10 w-full"
              >
                Створити посилання
              </Button>
            </>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-xl border border-line bg-surface px-3 py-2 text-xs">
                  {shareUrl}
                </code>
                <Button
                  variant="soft"
                  className="h-9 flex-none px-3"
                  onClick={copyLink}
                >
                  {copied ? "✓" : "Копіювати"}
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <a
                  href={shareUrl ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Відкрити →
                </a>
                <button
                  onClick={revokeShare}
                  disabled={shareBusy}
                  className="text-xs font-semibold text-red-500 hover:underline disabled:opacity-50"
                >
                  Відкликати
                </button>
              </div>
            </div>
          )}
          {shareError && (
            <p className="mt-2 text-xs font-medium text-red-500">{shareError}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Sidebar: compact changes panel ───────────────────────────────────────────

function SidebarChangesPanel({
  auditId,
  changesCount,
}: {
  auditId: string;
  changesCount: number;
}) {
  const { user } = useAuth();
  const hasFeature = user
    ? planHasChangeDetection(roleToPlanId(user.role))
    : false;
  const [changes, setChanges] = useState<PageChange[] | null>(null);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (hasFeature && changesCount > 0) {
      setFetching(true);
      apiFetch<{ changes: PageChange[] }>(`/audits/${auditId}/changes`)
        .then((r) => setChanges(r.changes))
        .finally(() => setFetching(false));
    }
  }, [auditId, changesCount, hasFeature]);

  if (!hasFeature) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted">
            <DiffIcon className="h-4 w-4" />
            <span className="text-sm font-semibold">Детекція змін</span>
          </div>
          <span className="text-xs text-muted" aria-label="Недоступно">
            🔒
          </span>
        </div>
        <p className="mt-1 text-xs text-muted">Між аудитами — у тарифі Standard</p>
        <Link
          href="/dashboard/billing"
          className="mt-2 block text-xs font-semibold text-brand-600 hover:underline"
        >
          Переглянути тарифи →
        </Link>
      </div>
    );
  }

  if (changesCount === 0) {
    return (
      <div className="card p-4">
        <div className="flex items-center gap-2">
          <DiffIcon className="h-4 w-4 text-emerald-500" />
          <span className="text-sm font-semibold">Зміни</span>
        </div>
        <p className="mt-1 text-xs text-muted">Без змін з минулого аудиту ✓</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <DiffIcon className="h-4 w-4 text-muted" />
          <span className="text-sm font-extrabold">Зміни</span>
        </div>
        <Badge className="bg-brand-50 text-brand-600">{changesCount}</Badge>
      </div>
      {fetching || !changes ? (
        <div className="py-6">
          <PageLoader />
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {changes.slice(0, 5).map((c, i) => (
            <li key={i} className="px-4 py-2.5">
              <Badge className={`${CHANGE_KIND_META[c.kind]?.color} mb-1`}>
                {CHANGE_KIND_META[c.kind]?.label}
              </Badge>
              <p className="truncate text-xs text-muted">{shortPath(c.url)}</p>
              {(c.oldValue || c.newValue) && (
                <p className="truncate text-xs text-muted">
                  {c.oldValue && <span className="line-through">{c.oldValue}</span>}
                  {c.oldValue && c.newValue && " → "}
                  {c.newValue && (
                    <span className="font-semibold text-ink">{c.newValue}</span>
                  )}
                </p>
              )}
            </li>
          ))}
          {changes.length > 5 && (
            <li className="px-4 py-2 text-xs font-semibold text-muted">
              +{changes.length - 5} інших змін
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

// ── Competitor Benchmark teaser (Premium, data infrastructure pending) ─────────

function CompetitorBenchmarkTeaser() {
  const { user } = useAuth();
  const isPremium = user ? roleToPlanId(user.role) === "premium" : false;

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold">Benchmark конкурентів</h2>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
              Premium
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {isPremium
              ? "Порівняння SEO-стану з конкурентами — у розробці, з'явиться незабаром."
              : "Порівняйте SEO-стан вашого магазину з конкурентами за оцінкою, критичними проблемами та швидкістю."}
          </p>
        </div>
        {!isPremium && (
          <Link href="/dashboard/billing" className="btn-soft h-10 flex-none px-5 text-sm">
            Дізнатися більше →
          </Link>
        )}
      </div>

      {/* Blurred placeholder bars */}
      <div
        className="pointer-events-none mt-4 flex gap-3 select-none"
        aria-hidden="true"
        style={{ filter: "blur(3px)", opacity: 0.35 }}
      >
        {(["Ваш магазин", "Конкурент A", "Конкурент B"] as const).map((label, i) => (
          <div key={label} className="flex-1 rounded-xl border border-line bg-surface p-3">
            <p className="mb-1 truncate text-xs font-semibold text-muted">{label}</p>
            <p className={`text-3xl font-extrabold ${i === 0 ? "text-ink" : "text-muted"}`}>
              {[72, 61, 85][i]}
            </p>
            <p className="text-xs text-muted">Здоров'я</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function shortPath(url: string): string {
  try {
    return new URL(url).pathname || url;
  } catch {
    return url;
  }
}

// ── PageSpeed section (full width) ────────────────────────────────────────────

function PageSpeedSection({ url }: { url?: string }) {
  const { user } = useAuth();
  const hasFeature = user ? planHasPageSpeed(roleToPlanId(user.role)) : false;
  const [result, setResult] = useState<PsiResult | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (!url) return;
    setFetching(true);
    setError(null);
    setResult(null);
    try {
      const res = await apiFetch<{ result: PsiResult }>("/audits/pagespeed", {
        method: "POST",
        body: { url, strategy: "mobile" },
      });
      setResult(res.result);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Помилка PageSpeed");
    } finally {
      setFetching(false);
    }
  }

  if (!hasFeature) {
    return (
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold">
              PageSpeed & Core Web Vitals
            </h2>
            <p className="mt-1 text-sm text-muted">
              Швидкість та Core Web Vitals від Google — доступно у тарифі
              Standard.
            </p>
          </div>
          <Link
            href="/dashboard/billing"
            className="btn-soft h-10 flex-none px-5 text-sm"
          >
            Переглянути тарифи →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">
            PageSpeed & Core Web Vitals
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Аналіз швидкості на мобільних · Google PageSpeed Insights
          </p>
        </div>
        {result && (
          <button
            onClick={run}
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            Оновити
          </button>
        )}
      </div>

      {!result && !fetching && (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button onClick={run} className="h-10 px-6">
            Перевірити швидкість
          </Button>
          <p className="text-xs text-muted">Перевірка займає до 30 секунд</p>
        </div>
      )}

      {fetching && (
        <div className="mt-4 flex items-center gap-3">
          <Spinner />
          <span className="text-sm text-muted">Аналізуємо швидкість сайту…</span>
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm font-medium text-red-500">{error}</p>
      )}

      {result && (
        <div className="mt-4 flex flex-wrap items-start gap-6">
          <div className="flex items-center gap-4">
            <div
              className={`grid h-20 w-20 flex-none place-items-center rounded-full border-4 ${scoreRingBorder(
                result.performanceScore
              )}`}
            >
              <span
                className={`text-3xl font-extrabold ${scoreColor(
                  result.performanceScore
                )}`}
              >
                {result.performanceScore ?? "—"}
              </span>
            </div>
            <div>
              <p className="text-sm font-bold">Продуктивність</p>
              <p className="text-xs text-muted">mobile · /100</p>
              {result.performanceScore != null && (
                <p
                  className={`mt-0.5 text-xs font-bold ${
                    scoreVerdict(result.performanceScore)?.cls
                  }`}
                >
                  {scoreVerdict(result.performanceScore)?.text}
                </p>
              )}
            </div>
          </div>

          <div className="grid min-w-[260px] flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            <Cwv
              label="LCP"
              hint="Largest Contentful Paint"
              value={
                result.lcpMs != null
                  ? `${(result.lcpMs / 1000).toFixed(1)} с`
                  : "—"
              }
              status={
                result.lcpMs != null
                  ? cwvStatus("lcp", result.lcpMs)
                  : undefined
              }
            />
            <Cwv
              label="CLS"
              hint="Cumulative Layout Shift"
              value={
                result.clsScore != null ? result.clsScore.toFixed(3) : "—"
              }
              status={
                result.clsScore != null
                  ? cwvStatus("cls", result.clsScore)
                  : undefined
              }
            />
            <Cwv
              label="FCP"
              hint="First Contentful Paint"
              value={
                result.fcpMs != null
                  ? `${(result.fcpMs / 1000).toFixed(1)} с`
                  : "—"
              }
              status={
                result.fcpMs != null
                  ? cwvStatus("fcp", result.fcpMs)
                  : undefined
              }
            />
            <Cwv
              label="TBT"
              hint="Total Blocking Time"
              value={
                result.tbtMs != null ? `${result.tbtMs} мс` : "—"
              }
              status={
                result.tbtMs != null
                  ? cwvStatus("tbt", result.tbtMs)
                  : undefined
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

const CWV_STATUS_CLS: Record<"good" | "warn" | "poor", string> = {
  good: "text-emerald-600 dark:text-emerald-400",
  warn: "text-amber-500 dark:text-amber-400",
  poor: "text-red-500 dark:text-red-400",
};

function Cwv({
  label,
  hint,
  value,
  status,
}: {
  label: string;
  hint?: string;
  value: string;
  status?: "good" | "warn" | "poor";
}) {
  return (
    <div
      className="rounded-xl border border-line bg-surface px-3 py-2.5"
      title={hint}
    >
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p
        className={`text-sm font-extrabold ${
          status ? CWV_STATUS_CLS[status] : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

// ── Issues panel with bulk actions ────────────────────────────────────────────

function IssuesPanel({ auditId, onUpdate }: { auditId: string; onUpdate?: () => void }) {
  const [data, setData] = useState<Paginated<Issue> | null>(null);
  const [severity, setSeverity] = useState("");
  const [page, setPage] = useState(1);
  const [fetching, setFetching] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [devView, setDevView] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function exportCsv() {
    setExporting(true);
    try {
      const res = await apiFetch<Paginated<Issue>>(`/audits/${auditId}/issues`, {
        params: { pageSize: 1000 },
      });
      const header = ["URL", "Тип", "Severity", "Повідомлення", "Статус"];
      const rows = res.data.map((i) => [i.pageUrl, i.type, i.severity, i.message, i.status]);
      const csv = [header, ...rows]
        .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");
      const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `issues-${auditId.slice(0, 8)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  const load = useCallback(async () => {
    setFetching(true);
    setSelected(new Set());
    try {
      const res = await apiFetch<Paginated<Issue>>(`/audits/${auditId}/issues`, {
        params: { page, pageSize: 8, severity: severity || undefined },
      });
      setData(res);
    } finally {
      setFetching(false);
    }
  }, [auditId, page, severity]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(issue: Issue, status: Issue["status"]) {
    await apiFetch(`/audits/issues/${issue.id}`, {
      method: "PATCH",
      body: { status },
    });
    if (status === "FIXED") {
      document.getElementById(`issue-row-${issue.id}`)?.classList.add("issue-flash");
      toast.success("Проблему виправлено");
    } else if (status === "IGNORED") {
      toast.success("Проблему проігноровано");
    }
    load();
    onUpdate?.();
  }

  async function bulkSetStatus(status: Issue["status"]) {
    if (selected.size === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        [...selected].map((issueId) =>
          apiFetch(`/audits/issues/${issueId}`, {
            method: "PATCH",
            body: { status },
          })
        )
      );
    } finally {
      setBulkBusy(false);
      load();
      onUpdate?.();
    }
  }

  const issues = data?.data ?? [];
  const allSelected =
    issues.length > 0 && issues.every((i) => selected.has(i.id));

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(issues.map((i) => i.id)));
    }
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-lg font-extrabold">Знайдені проблеми</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDevView((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              devView ? "bg-brand-500 text-on-lime" : "bg-surface text-muted hover:text-ink"
            }`}
            title="Developer view: показати типи перевірок"
          >
            {"</>"}
          </button>
          <button
            onClick={exportCsv}
            disabled={exporting}
            className="rounded-lg bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted hover:text-ink disabled:opacity-50"
            title="Завантажити CSV"
          >
            {exporting ? "…" : "↓ CSV"}
          </button>
          <Select
            options={SEV_OPTIONS}
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="h-9"
          />
        </div>
      </div>

      {/* Bulk action bar — visible when items are selected */}
      {selected.size > 0 && (
        <div className="flex items-center justify-between border-b border-line bg-brand-50 px-5 py-2.5 dark:bg-brand-100/20">
          <span className="text-xs font-semibold">
            Обрано: {selected.size}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => bulkSetStatus("FIXED")}
              disabled={bulkBusy}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 dark:hover:bg-emerald-500/15"
            >
              ✓ Виправлені
            </button>
            <button
              onClick={() => bulkSetStatus("IGNORED")}
              disabled={bulkBusy}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface disabled:opacity-50"
            >
              Ігнорувати
            </button>
            <button
              onClick={() => setSelected(new Set())}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {fetching ? (
        <div className="py-10">
          <PageLoader />
        </div>
      ) : !data || data.data.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">
          Проблем не знайдено 🎉
        </p>
      ) : (
        <>
          {/* Select-all header row */}
          <div className="flex items-center gap-3 border-b border-line bg-surface/60 px-5 py-2">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
              className="h-4 w-4 rounded accent-brand-500"
              aria-label="Обрати всі на сторінці"
            />
            <span className="text-xs font-semibold text-muted">
              Обрати всі
            </span>
          </div>

          <ul className="divide-y divide-line">
            {data.data.map((issue) => (
              <li key={issue.id} id={`issue-row-${issue.id}`} className="flex items-start gap-3 px-5 py-3.5">
                <input
                  type="checkbox"
                  checked={selected.has(issue.id)}
                  onChange={() => toggleOne(issue.id)}
                  className="mt-1.5 h-4 w-4 flex-none rounded accent-brand-500"
                  aria-label={`Обрати: ${issue.message}`}
                />
                <span
                  className={`mt-1.5 h-2 w-2 flex-none rounded-full ${SEVERITY_META[issue.severity]?.dot}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={SEVERITY_META[issue.severity]?.color}>
                      {SEVERITY_META[issue.severity]?.label}
                    </Badge>
                    {devView && (
                      <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-muted">
                        {issue.type}
                      </code>
                    )}
                    {issue.status !== "OPEN" && (
                      <span className="text-xs text-muted">
                        {issue.status === "FIXED" ? "✅ виправлено" : "🚫 ігнор"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {issue.message}
                  </p>
                  <p className="truncate text-xs text-muted">{issue.pageUrl}</p>
                </div>
                <div className="flex flex-none gap-1">
                  <button
                    onClick={() =>
                      setStatus(
                        issue,
                        issue.status === "FIXED" ? "OPEN" : "FIXED"
                      )
                    }
                    className="min-h-[32px] min-w-[32px] rounded-lg px-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/15"
                    title="Виправлено"
                    aria-label="Позначити виправленим"
                  >
                    ✓
                  </button>
                  <button
                    onClick={() =>
                      setStatus(
                        issue,
                        issue.status === "IGNORED" ? "OPEN" : "IGNORED"
                      )
                    }
                    className="min-h-[32px] min-w-[32px] rounded-lg px-2 text-xs font-semibold text-muted hover:bg-surface"
                    title="Ігнорувати"
                    aria-label="Ігнорувати проблему"
                  >
                    🚫
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-4">
            <Pagination meta={data.meta} onPage={setPage} />
          </div>
        </>
      )}
    </div>
  );
}

// ── Shared icon ───────────────────────────────────────────────────────────────

function DiffIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v6M9 6h6M5 21l4-9M19 21l-4-9M4 21h6M14 21h6" />
    </svg>
  );
}
