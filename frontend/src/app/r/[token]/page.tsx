"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, scoreColor, SEVERITY_META } from "@/lib/utils";
import { PageLoader } from "@/components/ui/Spinner";
import {
  IssueTypeGroups,
  PassedChecks,
  TopPages,
  ActionPlan,
  ReportLegend,
} from "@/components/report/ReportSections";
import type { PublicReport } from "@/types/api";

/** Public branded audit report — opened by the agency's client, no auth. */
export default function PublicReportPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<PublicReport>(`/public/reports/${token}`, { auth: false })
      .then(setData)
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Звіт не знайдено або посилання відкликано")
      );
  }, [token]);

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-surface text-muted">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
              <rect x="5" y="11" width="14" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h1 className="mt-3 text-lg font-extrabold">Звіт недоступний</h1>
          <p className="mt-1 text-sm text-muted">{error}</p>
        </div>
      </main>
    );
  }
  if (!data) return <PageLoader />;

  const { report, summary, branding } = data;
  const accent = branding.color;

  return (
    <main className="mx-auto max-w-3xl px-5 pb-16">
      {/* Branded header */}
      <header className="flex items-center gap-3 border-b border-line py-5">
        {branding.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={branding.logoUrl}
            alt={branding.brandName}
            className="h-9 w-9 rounded-[10px] object-contain"
          />
        ) : (
          <span
            className="grid h-9 w-9 place-items-center rounded-[10px] text-sm font-extrabold text-white"
            style={{ backgroundColor: accent }}
          >
            {branding.brandName[0]?.toUpperCase()}
          </span>
        )}
        <b className="text-lg font-extrabold tracking-tight">{branding.brandName}</b>
        <span className="ml-auto text-xs text-muted">Звіт аудиту</span>
      </header>

      {/* Summary */}
      <section className="card mt-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold">{report.storeName}</h1>
            <a
              href={report.storeUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm hover:underline"
              style={{ color: accent }}
            >
              {report.storeUrl}
            </a>
            <p className="mt-1 text-xs text-muted">
              Перевірено сторінок: {report.pagesTotal} ·{" "}
              {report.finishedAt ? formatDate(report.finishedAt) : "—"}
            </p>
          </div>
          <div
            className="grid h-20 w-20 flex-none place-items-center rounded-full border-4"
            style={{ borderColor: `${accent}33` }}
          >
            <div className="text-center">
              <span className={`block text-2xl font-extrabold leading-none ${scoreColor(report.score)}`}>
                {report.score ?? "—"}
              </span>
              <span className="text-[10px] text-muted">/100</span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <Metric label="Критичні" value={report.criticalCount} cls="text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400" />
          <Metric label="Попередження" value={report.warningCount} cls="text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400" />
          <Metric label="Інформаційні" value={report.infoCount} cls="text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400" />
        </div>
      </section>

      {/* Issues grouped by type with business impact */}
      {summary && summary.byType.length > 0 && (
        <div className="mt-6">
          <IssueTypeGroups byType={summary.byType} pagesTotal={report.pagesTotal} />
        </div>
      )}

      {summary && (summary.topPages.length > 0 || summary.passed.length > 0) && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <TopPages topPages={summary.topPages} />
          <PassedChecks passed={summary.passed} />
        </div>
      )}

      {summary && (
        <div className="mt-6">
          <ActionPlan byType={summary.byType} />
        </div>
      )}

      {/* Detailed flat list (top 50) */}
      <section className="card mt-6 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-extrabold">Детальний список проблем</h2>
        </div>
        {report.issues.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">Відкритих проблем немає 🎉</p>
        ) : (
          <ul className="divide-y divide-line">
            {report.issues.map((issue, i) => (
              <li key={i} className="flex items-start gap-3 px-5 py-3.5">
                <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${SEVERITY_META[issue.severity]?.dot}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{issue.message}</p>
                  <p className="truncate text-xs text-muted">{issue.pageUrl}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6">
        <ReportLegend />
      </div>

      <footer className="mt-8 text-center text-xs text-muted">
        Звіт підготовлено: <b className="text-ink">{branding.brandName}</b>
      </footer>
    </main>
  );
}

function Metric({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={`rounded-xl px-4 py-3 ${cls}`}>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-xs font-semibold opacity-80">{label}</p>
    </div>
  );
}
