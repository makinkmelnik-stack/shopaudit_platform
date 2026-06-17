"use client";

import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * Light/dark segmented control (moon / sun) — mirrors the Modes mockup.
 * The active half is a solid brand pill.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-line bg-card p-1",
        className
      )}
      role="group"
      aria-label="Перемикач теми"
    >
      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={theme === "dark"}
        aria-label="Темна тема"
        className={cn(
          "grid h-7 w-7 place-items-center rounded-full transition",
          theme === "dark" ? "bg-brand-600 text-white" : "text-muted hover:text-ink"
        )}
      >
        <MoonIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={theme === "light"}
        aria-label="Світла тема"
        className={cn(
          "grid h-7 w-7 place-items-center rounded-full transition",
          theme === "light" ? "bg-brand-600 text-white" : "text-muted hover:text-ink"
        )}
      >
        <SunIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}
function SunIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}
