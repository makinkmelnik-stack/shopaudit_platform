import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600",
        className
      )}
      role="status"
      aria-label="Завантаження"
    />
  );
}

export function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function SkeletonStatCards() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="card p-5">
          <div className="skeleton h-3 w-20 rounded" />
          <div className="skeleton mt-3 h-8 w-12 rounded" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTableRows({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-5 py-3.5">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className={`skeleton h-3 rounded ${c === 0 ? "w-40" : "w-20"}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonStoreCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-36 rounded" />
              <div className="skeleton h-3 w-52 rounded" />
            </div>
            <div className="skeleton h-6 w-16 rounded-full" />
          </div>
          <div className="skeleton mt-2 h-2.5 w-28 rounded" />
          <div className="mt-4 flex gap-2">
            <div className="skeleton h-9 flex-1 rounded-xl" />
            <div className="skeleton h-9 w-9 rounded-xl" />
            <div className="skeleton h-9 w-9 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonMonitorCards({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="space-y-1.5">
              <div className="skeleton h-4 w-40 rounded" />
              <div className="skeleton h-2.5 w-56 rounded" />
            </div>
          </div>
          <div className="divide-y divide-line">
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="flex items-center gap-3 px-5 py-3.5">
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton h-3 w-28 rounded" />
                  <div className="skeleton h-2.5 w-48 rounded" />
                </div>
                <div className="skeleton h-6 w-11 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
