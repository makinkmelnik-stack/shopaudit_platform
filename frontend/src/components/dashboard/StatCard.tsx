import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  accent = "brand",
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "brand" | "emerald" | "amber" | "red";
}) {
  const valueColors = {
    brand: "text-ink",
    emerald: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-500 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
  };
  return (
    <div className="card p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={cn("mt-2 text-3xl font-extrabold tracking-tight", valueColors[accent])}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
