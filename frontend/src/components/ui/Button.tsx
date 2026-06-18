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
    "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-all duration-150 ease-out hover:-translate-y-0.5 active:translate-y-px active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none disabled:transform-none";
  const variants = {
    primary:
      "bg-brand-500 text-on-lime hover:bg-brand-600 hover:shadow-[0_8px_24px_-6px_rgba(163,204,56,0.45)]",
    soft: "border border-brand-100 bg-brand-50 text-brand-600 hover:bg-brand-100",
    ghost: "text-muted hover:text-ink hover:translate-y-0 hover:shadow-none",
    danger: "bg-red-500 text-white hover:bg-red-600",
  };
  return (
    <button
      className={cn(base, variants[variant], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/20 border-t-current/70" />
      )}
      {children}
    </button>
  );
}
