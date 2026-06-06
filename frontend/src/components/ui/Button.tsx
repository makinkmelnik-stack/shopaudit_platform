import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "soft" | "ghost" | "danger";
  loading?: boolean;
}

export function Button({
  variant = "primary",
  loading,
  className,
  children,
  disabled,
  ...rest
}: Props) {
  const base =
    "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition active:translate-y-px disabled:opacity-60 disabled:pointer-events-none";
  const variants = {
    primary:
      "bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[0_14px_26px_-12px_rgba(37,99,235,.6)] hover:brightness-105",
    soft: "border border-brand-100 bg-brand-50 text-brand-600 hover:bg-brand-100",
    ghost: "text-muted hover:bg-slate-100 hover:text-ink",
    danger: "bg-red-500 text-white hover:bg-red-600",
  };
  return (
    <button
      className={cn(base, variants[variant], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      )}
      {children}
    </button>
  );
}
