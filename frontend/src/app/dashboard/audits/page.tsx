"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatDate, scoreColor, STATUS_META } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import type { Audit, Paginated } from "@/types/api";

const STATUS_OPTIONS = [
  { value: "", label: "Усі статуси" },
  { value: "COMPLETED", label: "Завершені" },
  { value: "RUNNING", label: "Виконуються" },
  { value: "PENDING", label: "В черзі" },
  { value: "FAILED", label: "Помилки" },
];

export default function AuditsPage() {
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
        <h1 className="text-2xl font-extrabold">Аудити</h1>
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
        <PageLoader />
      ) : !data || data.data.length === 0 ? (
        <EmptyState title="Аудитів не знайдено" hint="Запустіть аудит на сторінці магазинів" />
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-slate-50/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <th className="px-5 py-3">Магазин</th>
                  <th className="px-3 py-3">Статус</th>
                  <th className="px-3 py-3 text-center">Оцінка</th>
                  <th className="px-3 py-3 text-center">Проблеми</th>
                  <th className="px-5 py-3 text-right">Дата</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.data.map((a) => (
                  <tr key={a.id} className="group transition hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link href={`/dashboard/audits/${a.id}`} className="font-semibold group-hover:text-brand-600">
                        {a.store?.name}
                      </Link>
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
          <Pagination meta={data.meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
