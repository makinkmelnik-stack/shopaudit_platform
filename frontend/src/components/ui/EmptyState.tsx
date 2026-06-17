const DEFAULT_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
    <path d="M3 7h18M3 12h18M3 17h10" strokeLinecap="round" />
  </svg>
);

export function EmptyState({
  title,
  hint,
  icon,
  action,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl2 border border-dashed border-line bg-card/60 px-6 py-16 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-600">
        {icon ?? DEFAULT_ICON}
      </div>
      <p className="text-base font-bold text-ink">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action}
    </div>
  );
}
