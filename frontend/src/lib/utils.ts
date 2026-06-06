/** className combiner (no clsx dependency). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Score → tailwind text color. */
export function scoreColor(score: number | null | undefined): string {
  if (score == null) return "text-muted";
  if (score >= 80) return "text-emerald-600";
  if (score >= 50) return "text-amber-500";
  return "text-red-500";
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const SEVERITY_META: Record<
  string,
  { label: string; color: string; dot: string }
> = {
  CRITICAL: { label: "Критична", color: "text-red-600 bg-red-50", dot: "bg-red-500" },
  WARNING: { label: "Попередження", color: "text-amber-600 bg-amber-50", dot: "bg-amber-500" },
  INFO: { label: "Інфо", color: "text-blue-600 bg-blue-50", dot: "bg-blue-500" },
};

export const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING: { label: "В черзі", color: "text-slate-600 bg-slate-100" },
  RUNNING: { label: "Виконується", color: "text-blue-600 bg-blue-50" },
  COMPLETED: { label: "Завершено", color: "text-emerald-600 bg-emerald-50" },
  FAILED: { label: "Помилка", color: "text-red-600 bg-red-50" },
};
