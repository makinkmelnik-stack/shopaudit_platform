"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  cn,
  formatDate,
  MONITOR_STATE_META,
  MONITOR_TYPE_META,
} from "@/lib/utils";
import { roleToPlanId, planHasMonitoring } from "@/lib/plans";
import { Badge } from "@/components/ui/Badge";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { Upsell } from "@/components/ui/Upsell";
import { SkeletonMonitorCards, Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Monitor, MonitorType, Paginated, Store } from "@/types/api";

const ALL_TYPES: MonitorType[] = ["UPTIME", "SSL", "DOMAIN", "SITEMAP"];

export default function MonitoringPage() {
  const { user } = useAuth();
  const allowed = user ? planHasMonitoring(roleToPlanId(user.role)) : false;

  const [stores, setStores] = useState<Store[]>([]);
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [storesRes, monRes] = await Promise.all([
        apiFetch<Paginated<Store>>("/stores", { params: { pageSize: 100 } }),
        apiFetch<{ monitors: Monitor[] }>("/monitoring"),
      ]);
      setStores(storesRes.data);
      setMonitors(monRes.monitors);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "Не вдалося завантажити монітори");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) void load();
    else setLoading(false);
  }, [allowed, load]);

  if (loading) return (
    <div className="space-y-6">
      <div><div className="skeleton h-8 w-36 rounded" /><div className="skeleton mt-1.5 h-3 w-64 rounded" /></div>
      <SkeletonMonitorCards count={3} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Моніторинг</h1>
        <p className="text-sm text-muted">
          Стеження за доступністю, SSL, доменом і sitemap ваших магазинів
        </p>
      </div>

      {!allowed ? (
        <UpsellCard />
      ) : loadError ? (
        <ErrorNote message={loadError} />
      ) : stores.length === 0 ? (
        <EmptyState
          title="Спочатку додайте магазин"
          hint="Моніторинг налаштовується для кожного магазину окремо"
          action={
            <Link href="/dashboard/stores" className="btn-soft h-10 px-5 text-sm">
              До магазинів
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {stores.map((store) => (
            <StoreMonitors
              key={store.id}
              store={store}
              monitors={monitors.filter((m) => m.storeId === store.id)}
              onChange={load}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StoreMonitors({
  store,
  monitors,
  onChange,
}: {
  store: Store;
  monitors: Monitor[];
  onChange: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const byType = new Map(monitors.map((m) => [m.type, m]));

  async function toggle(type: MonitorType, enabled: boolean) {
    setBusy(true);
    setError(null);
    // Send the full desired set so the backend upserts all four types.
    const desired = ALL_TYPES.map((t) => ({
      type: t,
      enabled: t === type ? enabled : byType.get(t)?.enabled ?? false,
    }));
    try {
      await apiFetch(`/monitoring/store/${store.id}`, {
        method: "PUT",
        body: { monitors: desired },
      });
      await onChange();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Помилка збереження");
    } finally {
      setBusy(false);
    }
  }

  async function runNow(monitorId: string) {
    setRunningId(monitorId);
    try {
      await apiFetch(`/monitoring/${monitorId}/run`, { method: "POST" });
      await onChange();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Помилка перевірки");
    } finally {
      setRunningId(null);
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-extrabold">{store.name}</h2>
          <p className="truncate text-xs text-muted">{store.url}</p>
        </div>
        {busy && <Spinner className="h-4 w-4" />}
      </div>

      <div className="divide-y divide-line">
        {ALL_TYPES.map((type) => {
          const m = byType.get(type);
          const meta = MONITOR_TYPE_META[type];
          const state = m?.enabled ? MONITOR_STATE_META[m.lastState] : null;
          return (
            <div key={type} className="flex items-center gap-3 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{meta.label}</span>
                  {state && <Badge className={state.color}>{state.label}</Badge>}
                </div>
                <p className="truncate text-xs text-muted">
                  {m?.enabled
                    ? m.lastMessage
                      ? `${m.lastMessage} · ${m.lastCheckedAt ? formatDate(m.lastCheckedAt) : "ще не перевірено"}`
                      : "Заплановано · ще не перевірено"
                    : meta.hint}
                </p>
              </div>

              {m?.enabled && (
                <button
                  onClick={() => runNow(m.id)}
                  disabled={runningId === m.id}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-600 transition hover:bg-brand-50 disabled:opacity-50"
                >
                  {runningId === m.id ? "…" : "Перевірити"}
                </button>
              )}

              <Toggle
                checked={m?.enabled ?? false}
                disabled={busy}
                onChange={(v) => toggle(type, v)}
              />
            </div>
          );
        })}
      </div>

      {error && (
        <p className="border-t border-line px-5 py-2.5 text-xs font-medium text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 flex-none rounded-full transition disabled:opacity-50",
        checked ? "bg-brand-500" : "bg-line"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
          checked ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}

function UpsellCard() {
  return (
    <Upsell
      title="Моніторинг — у тарифі Basic і вище"
      description="Автоматичні перевірки доступності сайту, терміну SSL-сертифіката та домену, валідності sitemap — з миттєвими сповіщеннями про збій."
      icon={
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a10 10 0 100 20 10 10 0 000-20z" />
          <path d="M12 7v5l3 2" />
        </svg>
      }
    />
  );
}
