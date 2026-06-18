"use client";

import { useEffect, useState } from "react";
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
    brand: "text-brand-600",
    emerald: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-500 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
  };
  const hoverShadows = {
    brand: "hover:shadow-[0_8px_24px_-8px_rgba(163,204,56,0.4)]",
    emerald: "hover:shadow-[0_8px_24px_-8px_rgba(16,185,129,0.3)]",
    amber: "hover:shadow-[0_8px_24px_-8px_rgba(245,158,11,0.3)]",
    red: "hover:shadow-[0_8px_24px_-8px_rgba(239,68,68,0.3)]",
  };

  const numVal = typeof value === "number" ? value : null;
  const [display, setDisplay] = useState<number | string>(numVal != null ? 0 : value);

  useEffect(() => {
    if (numVal == null) { setDisplay(value); return; }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(numVal);
      return;
    }
    const steps = 30;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    let step = 0;
    const timer = setInterval(() => {
      step++;
      setDisplay(Math.round(numVal * ease(Math.min(step / steps, 1))));
      if (step >= steps) clearInterval(timer);
    }, 600 / steps);
    return () => clearInterval(timer);
  }, [numVal, value]);

  return (
    <div
      className={cn(
        "card cursor-default select-none p-5",
        "transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5",
        hoverShadows[accent],
      )}
    >
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={cn("mt-2 text-3xl font-extrabold tracking-tight", valueColors[accent])}>
        {display}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
