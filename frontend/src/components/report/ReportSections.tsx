/**
 * Shared sections of the redesigned audit report (dashboard + public page):
 * stat tiles, health trend, issues grouped by type with business impact,
 * passed checks, worst pages, prioritised action plan and the legend.
 */
import { cn } from "@/lib/utils";
import { IMPACT_BY_TYPE, buildActionPlan, buildQuickWins, isTemplateWide } from "@/lib/report";
import type { Severity, TypeSummary } from "@/types/api";

// ── Health trend badge (▲/▼ vs previous audit) ───────────────────────────────

export function ScoreTrend({
  score,
  previousScore,
}: {
  score: number | null;
  previousScore: number | null;
}) {
  if (score == null || previousScore == null) return null;
  const d = score - previousScore;
  if (d === 0) {
    return <span className="text-xs font-semibold text-muted">без змін (було {previousScore})</span>;
  }
  const up = d > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
        up
          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
          : "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400"
      )}
    >
      {up ? "▲" : "▼"} було {previousScore} — {up ? "покращення" : "погіршення"} на {Math.abs(d)} п.
    </span>
  );
}

// ── Stat tiles («перевірено / з проблемами / усього / критичних») ────────────

export function StatTiles({
  pagesTotal,
  pagesWithIssues,
  issuesCount,
  criticalCount,
}: {
  pagesTotal: number;
  pagesWithIssues: number;
  issuesCount: number;
  criticalCount: number;
}) {
  const pct = pagesTotal > 0 ? Math.round((pagesWithIssues / pagesTotal) * 100) : 0;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Tile value={pagesTotal} label="сторінок перевірено" />
      <Tile
        value={pagesTotal > 0 ? `${pct}%` : pagesWithIssues}
        label="сторінок з проблемами"
        hint={pagesTotal > 0 ? `${pagesWithIssues} із ${pagesTotal}` : undefined}
      />
      <Tile value={issuesCount} label="усього проблем" />
      <Tile
        value={criticalCount}
        label="критичних"
        cls={criticalCount > 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}
        urgent={criticalCount > 0}
        tag={criticalCount > 0 ? "Терміново" : "✓ Норма"}
      />
    </div>
  );
}

function Tile({
  value,
  label,
  hint,
  cls,
  urgent = false,
  tag,
}: {
  value: number | string;
  label: string;
  hint?: string;
  cls?: string;
  urgent?: boolean;
  tag?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-3",
        urgent
          ? "border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10"
          : "border-line bg-surface"
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <p className={cn("text-2xl font-extrabold leading-tight", cls)}>{value}</p>
        {tag && (
          <span
            className={cn(
              "mt-0.5 rounded-full px-1.5 py-0.5 text-xs font-bold",
              urgent
                ? "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400"
                : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            )}
          >
            {tag}
          </span>
        )}
      </div>
      {hint && <p className="text-xs font-semibold text-muted">{hint}</p>}
      <p className="text-xs font-semibold text-muted">{label}</p>
    </div>
  );
}

// ── Issues grouped by type, sectioned by severity ────────────────────────────

export const SEVERITY_SECTIONS: {
  severity: Severity;
  title: string;
  subtitle: string;
  accent: string;
  dot: string;
}[] = [
  {
    severity: "CRITICAL",
    title: "Критичні проблеми",
    subtitle: "потребують негайних дій",
    accent: "border-l-red-500",
    dot: "bg-red-500",
  },
  {
    severity: "WARNING",
    title: "Попередження",
    subtitle: "впливають на SEO та конверсію",
    accent: "border-l-amber-500",
    dot: "bg-amber-500",
  },
  {
    severity: "INFO",
    title: "Інформаційні",
    subtitle: "бажано виправити",
    accent: "border-l-blue-500",
    dot: "bg-blue-500",
  },
];

export function IssueTypeGroups({
  byType,
  pagesTotal,
}: {
  byType: TypeSummary[];
  pagesTotal: number;
}) {
  return (
    <div className="space-y-4">
      {SEVERITY_SECTIONS.map((section) => {
        const items = byType.filter((t) => t.severity === section.severity);
        if (items.length === 0) return null;
        return (
          <div key={section.severity} className={cn("card border-l-4 p-5", section.accent)}>
            <div className="mb-3 flex items-baseline gap-2">
              <h3 className="text-base font-extrabold">{section.title}</h3>
              <span className="text-xs text-muted">{section.subtitle}</span>
            </div>
            <div className="space-y-4">
              {items.map((t) => (
                <TypeRow key={t.type} item={t} pagesTotal={pagesTotal} dot={section.dot} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TypeRow({ item, pagesTotal, dot }: { item: TypeSummary; pagesTotal: number; dot: string }) {
  const impact = IMPACT_BY_TYPE[item.type];
  const templateWide = isTemplateWide(item, pagesTotal);
  const extra = item.pages - item.samples.length;

  return (
    <div className="border-b border-line pb-4 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("h-2 w-2 flex-none rounded-full", dot)} />
        <span className="text-sm font-bold">{item.label}</span>
        <span className="text-xs font-semibold text-muted">
          {item.pages} стор. {pagesTotal > 0 && `· ${item.pctPages}%`} · {item.count} випадків
        </span>
      </div>
      {impact && (
        <p className="mt-1 pl-4 text-sm text-muted">
          <b className="text-ink">Вплив:</b> {impact}
        </p>
      )}
      {templateWide && (
        <p className="mt-1.5 ml-4 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
          Охоплює {item.pctPages}% сторінок — найімовірніше, проблема в шаблоні. Одне виправлення
          в шаблоні закриє всі випадки.
        </p>
      )}
      {item.samples.length > 0 && (
        <p className="mt-1.5 truncate pl-4 text-xs text-muted">
          Приклади:{" "}
          {item.samples.map((s, i) => (
            <span key={s}>
              {i > 0 && ", "}
              <code className="rounded bg-surface px-1 py-0.5">{shortUrl(s)}</code>
            </span>
          ))}
          {extra > 0 && <span className="font-semibold"> (+{extra})</span>}
        </p>
      )}
    </div>
  );
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname.length > 1 ? u.pathname : u.hostname;
  } catch {
    return url;
  }
}

// ── «Що працює добре» + «Найпроблемніші сторінки» ────────────────────────────

export function PassedChecks({ passed }: { passed: { type: string; label: string }[] }) {
  if (passed.length === 0) return null;
  return (
    <div className="card p-5">
      <h3 className="mb-3 text-base font-extrabold">Що працює добре</h3>
      <ul className="space-y-1.5">
        {passed.map((p) => (
          <li key={p.type} className="flex items-start gap-2 text-sm">
            <span className="mt-0.5 flex-none text-emerald-500">✓</span>
            <span className="text-muted">{p.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TopPages({ topPages }: { topPages: { pageUrl: string; count: number }[] }) {
  if (topPages.length === 0) return null;
  const max = topPages[0]?.count ?? 1;
  return (
    <div className="card p-5">
      <h3 className="mb-3 text-base font-extrabold">Найпроблемніші сторінки</h3>
      <ul className="space-y-2.5">
        {topPages.map((p) => (
          <li key={p.pageUrl}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-xs font-medium">{shortUrl(p.pageUrl)}</span>
              <span className="flex-none text-xs font-extrabold">{p.count}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-brand-500"
                style={{ width: `${Math.round((p.count / max) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── «Пріоритетний план дій» ──────────────────────────────────────────────────

export function ActionPlan({ byType }: { byType: TypeSummary[] }) {
  const items = buildActionPlan(byType);
  if (items.length === 0) return null;
  return (
    <div className="card p-5">
      <h3 className="mb-4 text-base font-extrabold">Пріоритетний план дій</h3>
      <ol className="space-y-4">
        {items.map((a, i) => (
          <li key={i} className="flex gap-3">
            <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand-500 text-sm font-extrabold text-on-lime">
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">{a.action}</p>
              <p className="mt-0.5 text-sm text-muted">{a.advice}</p>
              <p className="mt-1 text-xs font-semibold text-muted">
                Зусилля: <b className="text-ink">{a.effort}</b> · Вплив:{" "}
                <b className="text-brand-600">{a.impact}</b>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ── «Виправте зараз» — quick wins (низькі зусилля / високий вплив) ───────────

export function QuickWins({ byType }: { byType: TypeSummary[] }) {
  const wins = buildQuickWins(byType);
  if (wins.length === 0) return null;
  return (
    <div className="card border-l-4 border-l-brand-500 p-5">
      <div className="mb-3 flex flex-wrap items-baseline gap-2">
        <span className="text-base" aria-hidden="true">⚡</span>
        <h3 className="text-base font-extrabold">Виправте зараз</h3>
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
  );
}

// ── «Як читати звіт» ─────────────────────────────────────────────────────────

export function ReportLegend() {
  return (
    <div className="card p-5">
      <h3 className="mb-2 text-sm font-extrabold">Як читати звіт</h3>
      <div className="grid gap-2 text-xs text-muted sm:grid-cols-3">
        <p>
          <b className="text-red-600 dark:text-red-400">Критичні</b> — блокують продажі чи
          індексацію, виправляти першими.
        </p>
        <p>
          <b className="text-amber-600 dark:text-amber-400">Попередження</b> — недоотриманий
          трафік і конверсія.
        </p>
        <p>
          <b className="text-blue-600 dark:text-blue-400">Інформаційні</b> — точки росту, не
          терміново.
        </p>
      </div>
      <p className="mt-2 text-xs text-muted">
        Здоров'я каталогу — зважена оцінка 0–100 (критичні проблеми важать більше за
        інформаційні). Динаміка рахується відносно попереднього аудиту.
      </p>
    </div>
  );
}
