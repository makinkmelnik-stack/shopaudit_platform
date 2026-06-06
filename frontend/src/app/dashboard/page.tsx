"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatDate, scoreColor, STATUS_META } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/Spinner";
import type { AnalyticsOverview } from "@/types/api";

export default function DashboardOverview() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AnalyticsOverview>("/analytics/overview")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  if (!data) return null;

  const sev = data.openIssuesBySeverity;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Огляд</h1>
        <p className="text-sm text-muted">Загальна статистика ваших аудитів</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Магазинів" value={data.cards.stores} />
        <StatCard label="Усього аудитів" value={data.cards.audits} accent="emerald" />
        <StatCard label="Завершено" value={data.cards.completedAudits} accent="emerald" />
        <StatCard
          label="Середня оцінка"
          value={data.cards.avgScore ?? "—"}
          hint="по завершених аудитах"
          accent={data.cards.avgScore && data.cards.avgScore >= 80 ? "emerald" : "amber"}
        />
      </div>

      {/* Open issues by severity */}
      <div className="card p-5">
        <h2 className="mb-4 text-base font-extrabold">Відкриті проблеми</h2>
        <div className="grid grid-cols-3 gap-4">
          <SeverityBar label="Критичні" value={sev.CRITICAL} total={sev.CRITICAL + sev.WARNING + sev.INFO} cls="bg-red-500" />
          <SeverityBar label="Попередження" value={sev.WARNING} total={sev.CRITICAL + sev.WARNING + sev.INFO} cls="bg-amber-500" />
          <SeverityBar label="Інформаційні" value={sev.INFO} total={sev.CRITICAL + sev.WARNING + sev.INFO} cls="bg-blue-500" />
        </div>
      </div>

      {/* Recent audits */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-extrabold">Останні аудити</h2>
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
                className="flex items-center justify-between px-5 py-3.5 transition hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{a.store?.name}</p>
                  <p className="truncate text-xs text-muted">{formatDate(a.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  {a.score != null && (
                    <span className={`text-sm font-extrabold ${scoreColor(a.score)}`}>{a.score}</span>
                  )}
                  <Badge className={STATUS_META[a.status]?.color}>
                    {STATUS_META[a.status]?.label}
                  </Badge>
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
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <span className="text-lg font-extrabold">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full ${cls}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
