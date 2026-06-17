"use client";

import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  MATRIX,
  PLANS,
  roleToPlanId,
  type PlanId,
} from "@/lib/plans";

export default function BillingPage() {
  const { user } = useAuth();
  const currentPlan: PlanId = user ? roleToPlanId(user.role) : "free";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Тарифи</h1>
        <p className="text-sm text-muted">
          Що відкривається на кожному рівні. Поточний тариф —{" "}
          <b className="text-ink">{PLANS.find((p) => p.id === currentPlan)?.name}</b>.
        </p>
      </div>

      {/* Tier cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          return (
            <div
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-xl2 border bg-card p-5 shadow-card transition",
                isCurrent
                  ? "border-brand-500 ring-2 ring-brand-500/25"
                  : plan.popular
                  ? "border-brand-500 ring-2 ring-brand-500/15"
                  : "border-line"
              )}
            >
              {isCurrent && (
                <span className="absolute -top-2.5 right-5 rounded-full bg-brand-500 px-2.5 py-0.5 text-[11px] font-extrabold text-on-lime">
                  ✓ Ваш тариф
                </span>
              )}
              {plan.popular && !isCurrent && (
                <span className="absolute -top-2.5 left-5 rounded-full bg-brand-600 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
                  Популярний
                </span>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xl">{plan.emoji}</span>
                <h3 className="text-lg font-extrabold">{plan.name}</h3>
              </div>
              <p className="mt-0.5 text-xs text-muted">{plan.tagline}</p>

              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight">
                  ${plan.priceUsd}
                </span>
                <span className="text-sm text-muted">
                  {plan.priceUsd === 0 ? "" : `/міс · ~${plan.priceUah}₴`}
                </span>
              </div>

              <p className="mt-3 text-xs font-medium text-muted">{plan.limitsLine}</p>

              <ul className="mt-4 flex-1 space-y-2">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex gap-2 text-sm">
                    <CheckIcon className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                    <span className="text-muted">{h}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={isCurrent}
                className={cn(
                  "mt-5 h-10 rounded-xl text-sm font-bold transition",
                  isCurrent
                    ? "cursor-default border border-line text-muted"
                    : plan.popular
                    ? "btn-primary"
                    : "btn-soft"
                )}
              >
                {isCurrent ? "Ваш тариф" : "Обрати"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Comparison matrix */}
      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-lg font-extrabold">Порівняння можливостей</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="px-5 py-3 font-semibold text-muted">Можливість</th>
                {PLANS.map((p) => (
                  <th
                    key={p.id}
                    className={cn(
                      "px-4 py-3 text-center font-extrabold",
                      p.id === currentPlan ? "text-brand-600" : "text-ink"
                    )}
                  >
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row, i) => (
                <tr key={row.label} className={cn("border-b border-line", i % 2 === 1 && "bg-surface/50")}>
                  <td className="px-5 py-3 text-muted">{row.label}</td>
                  {PLANS.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center">
                      <Cell value={row.cells[p.id]} highlight={p.id === currentPlan} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Cell({ value, highlight }: { value: string | boolean; highlight: boolean }) {
  if (value === true)
    return <CheckIcon className={cn("mx-auto h-4 w-4", highlight ? "text-brand-600" : "text-emerald-500")} />;
  if (value === false || value === "—")
    return <span className="text-line">—</span>;
  return <span className="text-xs font-semibold text-muted">{value}</span>;
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={className} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );
}
