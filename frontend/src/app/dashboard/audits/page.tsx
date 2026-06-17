"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatDate, scoreColor, STATUS_META } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonTableRows } from "@/components/ui/Spinner";
import type { Audit, Paginated } from "@/types/api";

const STATUS_OPTIONS = [
  { value: "", label: "Усі статуси" },
  { value: "COMPLETED", label: "Завершені" },
  { value: "RUNNING", label: "Виконуються" },
  { value: "PENDING", label: "В черзі" },
  { value: "FAILED", label: "Помилки" },
];

export default function AuditsPage() {
  const router = useRouter();
  const [data, setData] = useState<Paginated<Audit> | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<Paginated<Audit>>("/audits", {
        params: { page, pageSize: 10, status: status || undefined, search },
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const t = setTimeout(load, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Аудити</h1>
        <p className="text-sm text-muted">Історія перевірок та звіти</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Пошук за магазином…"
          className="input-base h-11 max-w-xs"
        />
        <Select
          options={STATUS_OPTIONS}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <SkeletonTableRows rows={6} cols={5} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Аудитів не знайдено"
          hint="Запустіть перший аудит зі сторінки магазинів"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3 8-8M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7" />
            </svg>
          }
          action={
            <a href="/dashboard/stores" className="btn-primary mt-1 h-10 px-5 text-sm">
              Перейти до магазинів →
            </a>
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface/60 text-left text-xs font-semibold text-muted">
                  <th className="px-5 py-3">Магазин</th>
                  <th className="px-3 py-3">Статус</th>
                  <th className="px-3 py-3 text-center">Оцінка</th>
                  <th className="px-3 py-3 text-center">Проблеми</th>
                  <th className="px-5 py-3 text-right">Дата</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.data.map((a) => (
                  <tr
                    key={a.id}
                    className="group cursor-pointer transition hover:bg-surface"
                    onClick={() => router.push(`/dashboard/audits/${a.id}`)}
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-semibold group-hover:text-brand-600">{a.store?.name}</span>
                      <p className="truncate text-xs text-muted">{a.store?.url}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge className={STATUS_META[a.status]?.color}>{STATUS_META[a.status]?.label}</Badge>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <span className={`font-extrabold ${scoreColor(a.score)}`}>{a.score ?? "—"}</span>
                    </td>
                    <td className="px-3 py-3.5 text-center text-muted">{a.issuesCount}</td>
                    <td className="px-5 py-3.5 text-right text-xs text-muted">{formatDate(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
          <Pagination meta={data.meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
