import { cn } from "@/lib/utils";
import type { SelectHTMLAttributes } from "react";

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  options: { value: string; label: string }[];
}

export function Select({ options, className, ...rest }: Props) {
  return (
    <select
      className={cn(
        "h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink shadow-soft outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15",
        className
      )}
      {...rest}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
