"use client";

import { cn } from "@/lib/utils";
import type { PaginatedMeta } from "@/types/api";

export function Pagination({
  meta,
  onPage,
}: {
  meta: PaginatedMeta;
  onPage: (page: number) => void;
}) {
  if (meta.totalPages <= 1) return null;

  // Build a compact page window around the current page.
  const pages: number[] = [];
  const from = Math.max(1, meta.page - 2);
  const to = Math.min(meta.totalPages, meta.page + 2);
  for (let p = from; p <= to; p++) pages.push(p);

  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <span className="text-sm text-muted">
        {meta.total} записів · стор. {meta.page}/{meta.totalPages}
      </span>
      <div className="flex items-center gap-1">
        <PageBtn disabled={!meta.hasPrev} onClick={() => onPage(meta.page - 1)}>
          ←
        </PageBtn>
        {from > 1 && <span className="px-1 text-muted">…</span>}
        {pages.map((p) => (
          <PageBtn key={p} active={p === meta.page} onClick={() => onPage(p)}>
            {p}
          </PageBtn>
        ))}
        {to < meta.totalPages && <span className="px-1 text-muted">…</span>}
        <PageBtn disabled={!meta.hasNext} onClick={() => onPage(meta.page + 1)}>
          →
        </PageBtn>
      </div>
    </div>
  );
}

function PageBtn({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "min-w-9 h-9 rounded-lg px-2 text-sm font-semibold transition",
        active
          ? "bg-brand-600 text-white"
          : "border border-line bg-white text-ink hover:bg-slate-50",
        disabled && "opacity-40 pointer-events-none"
      )}
    >
      {children}
    </button>
  );
}
