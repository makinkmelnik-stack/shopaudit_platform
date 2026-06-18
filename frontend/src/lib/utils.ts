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

/** Password strength scorer — 0-5 score, labels in Ukrainian. Returns empty label for empty input. */
export function passwordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: "Слабкий", color: "#ef4444" };
  if (score <= 3) return { score, label: "Середній", color: "#f59e0b" };
  return { score, label: "Надійний", color: "#10b981" };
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
  CRITICAL: {
    label: "Критична",
    color: "text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400",
    dot: "bg-red-500",
  },
  WARNING: {
    label: "Попередження",
    color: "text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  INFO: {
    label: "Інфо",
    color: "text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400",
    dot: "bg-blue-500",
  },
};

export const MONITOR_STATE_META: Record<
  string,
  { label: string; color: string; dot: string }
> = {
  OK: { label: "Працює", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400", dot: "bg-emerald-500" },
  WARNING: { label: "Увага", color: "text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400", dot: "bg-amber-500" },
  DOWN: { label: "Збій", color: "text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400", dot: "bg-red-500" },
  UNKNOWN: { label: "Невідомо", color: "text-slate-600 bg-slate-100 dark:bg-slate-500/20 dark:text-slate-300", dot: "bg-slate-400" },
};

export const CHANGE_KIND_META: Record<string, { label: string; color: string }> = {
  ADDED: { label: "Нова сторінка", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400" },
  REMOVED: { label: "Видалено", color: "text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400" },
  PRICE: { label: "Ціна", color: "text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400" },
  TITLE: { label: "Заголовок", color: "text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400" },
  META: { label: "Опис", color: "text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400" },
  CONTENT: { label: "Контент", color: "text-slate-600 bg-slate-100 dark:bg-slate-500/20 dark:text-slate-300" },
};

export const MONITOR_TYPE_META: Record<string, { label: string; hint: string }> = {
  UPTIME: { label: "Доступність", hint: "Сайт відповідає (uptime)" },
  SSL: { label: "SSL-сертифікат", hint: "Термін дії сертифіката" },
  DOMAIN: { label: "Домен", hint: "Термін реєстрації домену" },
  SITEMAP: { label: "Sitemap", hint: "Валідність sitemap.xml" },
};

export const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING: { label: "В черзі", color: "text-slate-600 bg-slate-100 dark:bg-slate-500/20 dark:text-slate-300" },
  RUNNING: { label: "Виконується", color: "text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400" },
  COMPLETED: { label: "Завершено", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400" },
  FAILED: { label: "Помилка", color: "text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400" },
};
