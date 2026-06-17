import Link from "next/link";

/**
 * Plan-upsell card shown in place of a gated feature.
 * `compact` renders a slim one-line row; default is the large centered card.
 */
export function Upsell({
  title,
  description,
  icon,
  compact,
}: {
  title?: string;
  description: string;
  icon?: React.ReactNode;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <p className="text-sm text-muted">{description}</p>
        <Link href="/dashboard/billing" className="btn-soft h-9 px-5 text-sm">
          Тарифи
        </Link>
      </div>
    );
  }
  return (
    <div className="card p-6 text-center sm:p-10">
      {icon && (
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          {icon}
        </div>
      )}
      {title && <h2 className="mt-4 text-lg font-extrabold">{title}</h2>}
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">{description}</p>
      <Link href="/dashboard/billing" className="btn-primary mt-5 inline-flex px-6">
        Переглянути тарифи
      </Link>
    </div>
  );
}
