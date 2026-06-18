"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, scoreColor, STATUS_META } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/Badge";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { SkeletonStatCards, SkeletonTableRows } from "@/components/ui/Spinner";
import type { AnalyticsOverview } from "@/types/api";

export default function DashboardOverview() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AnalyticsOverview>("/analytics/overview")
      .then(setData)
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : "Не вдалося завантажити дані")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="space-y-6">
      <div><div className="skeleton h-8 w-32 rounded" /><div className="skeleton mt-1.5 h-3 w-48 rounded" /></div>
      <SkeletonStatCards />
      <SkeletonTableRows rows={4} cols={3} />
    </div>
  );
  if (error) return <ErrorNote message={error} />;
  if (!data) return null;

  const sev = data.openIssuesBySeverity;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Огляд</h1>
        <p className="text-sm text-muted">Загальна статистика ваших аудитів</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Магазинів", value: data.cards.stores, accent: "brand" as const },
          { label: "Усього аудитів", value: data.cards.audits, accent: "emerald" as const },
          { label: "Завершено", value: data.cards.completedAudits, accent: "emerald" as const },
          {
            label: "Середня оцінка",
            value: data.cards.avgScore ?? "—",
            hint: "по завершених аудитах",
            accent: (data.cards.avgScore && data.cards.avgScore >= 80 ? "emerald" : "amber") as "emerald" | "amber",
          },
        ].map((card, i) => (
          <div
            key={card.label}
            className="animate-fadeUp"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <StatCard {...card} />
          </div>
        ))}
      </div>

      {/* Open issues by severity */}
      <div className="card p-5">
        <h2 className="mb-4 text-lg font-extrabold">Відкриті проблеми</h2>
        <div className="grid grid-cols-3 gap-4">
          <SeverityBar label="Критичні" value={sev.CRITICAL} total={sev.CRITICAL + sev.WARNING + sev.INFO} cls="bg-red-500" />
          <SeverityBar label="Попередження" value={sev.WARNING} total={sev.CRITICAL + sev.WARNING + sev.INFO} cls="bg-amber-500" />
          <SeverityBar label="Інформаційні" value={sev.INFO} total={sev.CRITICAL + sev.WARNING + sev.INFO} cls="bg-blue-500" />
        </div>
      </div>

      {/* Recent audits */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-extrabold">Останні аудити</h2>
          <Link href="/dashboard/audits" className="text-sm font-semibold text-brand-600">
            Усі →
          </Link>
        </div>
        {data.recentAudits.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Аудитів ще немає</p>
        ) : (
          <div className="divide-y divide-line">
            {data.recentAudits.map((a) => (
              <Link
                key={a.id}
                href={`/dashboard/audits/${a.id}`}
                className="group flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-surface"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{a.store?.name}</p>
                  <p className="truncate text-xs text-muted">{formatDate(a.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {a.score != null && (
                    <span className={`text-sm font-extrabold ${scoreColor(a.score)}`}>{a.score}</span>
                  )}
                  <Badge className={STATUS_META[a.status]?.color}>
                    {STATUS_META[a.status]?.label}
                  </Badge>
                  <svg
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                    strokeLinecap="round" strokeLinejoin="round"
                    className="h-3.5 w-3.5 flex-none text-muted opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                    aria-hidden="true"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SeverityBar({
  label,
  value,
  total,
  cls,
}: {
  label: string;
  value: number;
  total: number;
  cls: string;
}) {
  const target = total > 0 ? Math.round((value / total) * 100) : 0;
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let id: ReturnType<typeof requestAnimationFrame>;
    const t = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setWidth(target));
    });
    return () => { cancelAnimationFrame(t); cancelAnimationFrame(id); };
  }, [target]);

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <span className="text-lg font-extrabold">{value}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${cls}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
