"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch, ApiError } from "@/lib/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { roleToPlanId, planHasAnalytics, planHasMonitoring } from "@/lib/plans";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Upsell } from "@/components/ui/Upsell";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { SkeletonTableRows, Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import type {
  GoogleStatus,
  IntegrationSources,
  IntegrationOverview,
  NotificationChannel,
  NotificationType,
  Paginated,
  Store,
} from "@/types/api";

export default function IntegrationsPage() {
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected")) setBanner({ kind: "ok", text: "Google-акаунт підключено ✓" });
    else if (params.get("error")) setBanner({ kind: "err", text: "Не вдалося підключити Google-акаунт" });
    if (params.toString()) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Інтеграції</h1>
        <p className="text-sm text-muted">Сповіщення, Google Analytics 4 та Search Console</p>
      </div>

      {banner && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3 text-sm font-medium",
            banner.kind === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "border-red-200 bg-red-50 text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
          )}
        >
          {banner.text}
        </div>
      )}

      <NotificationsSection />
      <GoogleSection />
    </div>
  );
}

// ── Notifications (Slack / Discord) — Basic+ ─────────────────────────────────

function NotificationsSection() {
  const { user } = useAuth();
  const allowed = user ? planHasMonitoring(roleToPlanId(user.role)) : false;
  const [channels, setChannels] = useState<NotificationChannel[] | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      const { channels } = await apiFetch<{ channels: NotificationChannel[] }>("/notifications");
      setChannels(channels);
    } catch {
      setChannels([]); // section stays usable; adding a channel re-surfaces errors
    }
  }, []);

  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Сповіщення</h2>
        {allowed && (
          <Button variant="soft" className="h-9" onClick={() => setAdding((v) => !v)}>
            {adding ? "Скасувати" : "+ Канал"}
          </Button>
        )}
      </div>

      {!allowed ? (
        <SlimUpsell text="Сповіщення Slack / Discord — у тарифі Basic і вище." />
      ) : (
        <>
          {adding && (
            <AddChannelForm
              onAdded={() => {
                setAdding(false);
                void load();
              }}
            />
          )}
          {channels === null ? (
            <SkeletonTableRows rows={2} cols={3} />
          ) : channels.length === 0 && !adding ? (
            <div className="card p-5 text-sm text-muted">
              Каналів ще немає. Додайте Slack або Discord webhook, щоб отримувати алерти моніторингу
              (OK→Збій) та звіти аудитів.
            </div>
          ) : (
            channels.map((c) => <ChannelRow key={c.id} channel={c} onChange={load} />)
          )}
        </>
      )}
    </section>
  );
}

function AddChannelForm({ onAdded }: { onAdded: () => void }) {
  const [type, setType] = useState<NotificationType>("SLACK");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/notifications", {
        method: "POST",
        body: { type, webhookUrl, label: label || undefined },
      });
      onAdded();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Помилка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card space-y-3 p-5">
      <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
        <Select
          options={[
            { value: "SLACK", label: "Slack" },
            { value: "DISCORD", label: "Discord" },
          ]}
          value={type}
          onChange={(e) => setType(e.target.value as NotificationType)}
          className="h-11"
        />
        <Input
          value={webhookUrl}
          onChange={(e) => setWebhookUrl(e.target.value)}
          placeholder={
            type === "SLACK"
              ? "https://hooks.slack.com/services/…"
              : "https://discord.com/api/webhooks/…"
          }
        />
      </div>
      <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Назва (необов'язково)" />
      {error && <p className="text-sm font-medium text-red-500">{error}</p>}
      <Button onClick={submit} loading={loading} disabled={!webhookUrl}>
        Додати канал
      </Button>
    </div>
  );
}

function ChannelRow({
  channel,
  onChange,
}: {
  channel: NotificationChannel;
  onChange: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState(false);

  async function patch(field: Partial<Pick<NotificationChannel, "enabled" | "alertOnDown" | "notifyOnAudit">>) {
    setBusy(true);
    try {
      await apiFetch(`/notifications/${channel.id}`, { method: "PUT", body: field });
      await onChange();
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setTestMsg(null);
    try {
      await apiFetch(`/notifications/${channel.id}/test`, { method: "POST" });
      setTestMsg("Надіслано ✓");
    } catch (e) {
      setTestMsg(e instanceof ApiError ? e.message : "Помилка");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    setToDelete(false);
    setBusy(true);
    await apiFetch(`/notifications/${channel.id}`, { method: "DELETE" });
    await onChange();
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600">
            {channel.type === "SLACK" ? "Slack" : "Discord"}
          </span>
          <span className="text-sm font-semibold">{channel.label || "Канал"}</span>
        </div>
        <div className="flex items-center gap-2">
          {testMsg && <span className="text-xs font-medium text-muted">{testMsg}</span>}
          <button
            onClick={test}
            disabled={busy}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 disabled:opacity-50"
          >
            Тест
          </button>
          <button
            onClick={() => setToDelete(true)}
            disabled={busy}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-500/15"
          >
            Видалити
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <TogglePill on={channel.enabled} disabled={busy} onClick={() => patch({ enabled: !channel.enabled })}>
          Увімкнено
        </TogglePill>
        <TogglePill on={channel.alertOnDown} disabled={busy} onClick={() => patch({ alertOnDown: !channel.alertOnDown })}>
          Алерти моніторингу
        </TogglePill>
        <TogglePill on={channel.notifyOnAudit} disabled={busy} onClick={() => patch({ notifyOnAudit: !channel.notifyOnAudit })}>
          Звіти аудитів
        </TogglePill>
      </div>
      <ConfirmModal
        open={toDelete}
        title="Видалити канал"
        message={`Видалити канал «${channel.label || "Канал"}»? Сповіщення через нього надходити не будуть.`}
        confirmLabel="Видалити"
        dangerous
        onClose={() => setToDelete(false)}
        onConfirm={() => { void confirmDelete(); }}
      />
    </div>
  );
}

function TogglePill({
  on,
  disabled,
  onClick,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-semibold transition disabled:opacity-50",
        on
          ? "border-brand-500 bg-brand-50 text-brand-600"
          : "border-line bg-surface text-muted hover:text-ink"
      )}
    >
      {on ? "✓ " : ""}
      {children}
    </button>
  );
}

// ── Google (GA4 / GSC) — Standard+ ───────────────────────────────────────────

function GoogleSection() {
  const { user } = useAuth();
  const allowed = user ? planHasAnalytics(roleToPlanId(user.role)) : false;
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const s = await apiFetch<GoogleStatus>("/integrations/google/status");
      setStatus(s);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "Не вдалося отримати статус Google");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) void loadStatus();
    else setLoading(false);
  }, [allowed, loadStatus]);

  async function connect() {
    const { url } = await apiFetch<{ url: string }>("/integrations/google/auth-url");
    window.location.href = url;
  }

  async function doDisconnect() {
    setConfirmDisconnect(false);
    await apiFetch("/integrations/google", { method: "DELETE" });
    await loadStatus();
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold">Google Analytics 4 · Search Console</h2>

      {!allowed ? (
        <SlimUpsell text="GA4 / Search Console — у тарифі Standard і вище." />
      ) : loading ? (
        <SkeletonTableRows rows={1} cols={3} />
      ) : loadError ? (
        <ErrorNote message={loadError} />
      ) : !status?.configured ? (
        <div className="card p-6">
          <p className="text-sm text-muted">
            Google OAuth не налаштовано на сервері (потрібні{" "}
            <code className="rounded bg-surface px-1.5 py-0.5">GOOGLE_CLIENT_ID/SECRET</code> +{" "}
            <code className="rounded bg-surface px-1.5 py-0.5">INTEGRATIONS_ENC_KEY</code>).
          </p>
        </div>
      ) : !status.connected ? (
        <div className="card p-6 text-center sm:p-10">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <GoogleIcon className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-extrabold">Підключіть Google-акаунт</h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
            Накладіть дані GA4 (сесії, користувачі) та Search Console (кліки, покази, CTR, позиція)
            на ваші магазини.
          </p>
          <Button onClick={connect} className="mt-5">
            Підключити Google
          </Button>
        </div>
      ) : (
        <ConnectedView status={status} onDisconnect={() => setConfirmDisconnect(true)} />
      )}
      <ConfirmModal
        open={confirmDisconnect}
        title="Відключити Google-акаунт"
        message="Відключити Google-акаунт? Дані GA4 і Search Console більше не відображатимуться."
        confirmLabel="Відключити"
        dangerous
        onClose={() => setConfirmDisconnect(false)}
        onConfirm={() => { void doDisconnect(); }}
      />
    </section>
  );
}

function ConnectedView({
  status,
  onDisconnect,
}: {
  status: GoogleStatus;
  onDisconnect: () => void;
}) {
  const [stores, setStores] = useState<Store[]>([]);
  const [sources, setSources] = useState<IntegrationSources | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [storesRes, src] = await Promise.all([
      apiFetch<Paginated<Store>>("/stores", { params: { pageSize: 100 } }),
      apiFetch<IntegrationSources>("/integrations/google/sources").catch(() => ({
        sites: [],
        properties: [],
      })),
    ]);
    setStores(storesRes.data);
    setSources(src);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15">
            <GoogleIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold">{status.email ?? "Google-акаунт"}</p>
            <p className="text-xs text-muted">Підключено · GA4 + Search Console</p>
          </div>
        </div>
        <Button variant="ghost" onClick={onDisconnect} className="h-9">
          Відключити
        </Button>
      </div>

      {loading ? (
        <SkeletonTableRows rows={2} cols={3} />
      ) : stores.length === 0 ? (
        <EmptyState
          title="Спочатку додайте магазин"
          hint="Прив'яжіть GSC-сайт і GA4-властивість до кожного магазину"
          action={
            <Link href="/dashboard/stores" className="btn-soft h-10 px-5 text-sm">
              До магазинів
            </Link>
          }
        />
      ) : (
        stores.map((store) => <StoreLinkRow key={store.id} store={store} sources={sources} />)
      )}
    </div>
  );
}

function StoreLinkRow({
  store,
  sources,
}: {
  store: Store;
  sources: IntegrationSources | null;
}) {
  const [gsc, setGsc] = useState(store.gscSiteUrl ?? "");
  const [ga4, setGa4] = useState(store.ga4PropertyId ?? "");
  const [saving, setSaving] = useState(false);
  const [overview, setOverview] = useState<IntegrationOverview | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const siteOptions = [
    { value: "", label: "— GSC сайт —" },
    ...(sources?.sites.map((s) => ({ value: s.siteUrl, label: s.siteUrl })) ?? []),
  ];
  const propOptions = [
    { value: "", label: "— GA4 властивість —" },
    ...(sources?.properties.map((p) => ({ value: p.property, label: p.displayName })) ?? []),
  ];

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/integrations/google/stores/${store.id}`, {
        method: "PUT",
        body: { gscSiteUrl: gsc || null, ga4PropertyId: ga4 || null },
      });
      toast.success("Інтеграцію збережено");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Помилка збереження");
    } finally {
      setSaving(false);
    }
  }

  async function loadOverview() {
    setLoadingData(true);
    setError(null);
    try {
      const data = await apiFetch<IntegrationOverview>(
        `/integrations/google/overview/${store.id}`
      );
      setOverview(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Помилка отримання даних");
    } finally {
      setLoadingData(false);
    }
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold">{store.name}</h3>
          <p className="truncate text-xs text-muted">{store.url}</p>
        </div>
        <Button onClick={save} loading={saving} variant="soft" className="h-9">
          Зберегти
        </Button>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Select options={siteOptions} value={gsc} onChange={(e) => setGsc(e.target.value)} className="h-10" />
        <Select options={propOptions} value={ga4} onChange={(e) => setGa4(e.target.value)} className="h-10" />
      </div>

      {(store.gscSiteUrl || store.ga4PropertyId) && (
        <button
          onClick={loadOverview}
          disabled={loadingData}
          className="mt-3 text-xs font-semibold text-brand-600 hover:underline disabled:opacity-50"
        >
          {loadingData ? "Завантаження…" : "Показати дані за 28 днів"}
        </button>
      )}

      {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}

      {loadingData && (
        <div className="mt-3 flex items-center gap-2">
          <Spinner className="h-4 w-4" />
          <span className="text-xs text-muted">Запит до Google…</span>
        </div>
      )}

      {overview && (
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {overview.gsc ? (
            <>
              <Stat label="Кліки (GSC)" value={overview.gsc.clicks.toLocaleString("uk-UA")} />
              <Stat label="Покази" value={overview.gsc.impressions.toLocaleString("uk-UA")} />
              <Stat label="CTR" value={`${overview.gsc.ctr}%`} />
              <Stat label="Позиція" value={String(overview.gsc.position)} />
            </>
          ) : (
            <p className="col-span-full text-xs text-muted">GSC: немає даних або не привʼязано.</p>
          )}
          {overview.ga4 ? (
            <>
              <Stat label="Сесії (GA4)" value={overview.ga4.sessions.toLocaleString("uk-UA")} />
              <Stat label="Користувачі" value={overview.ga4.totalUsers.toLocaleString("uk-UA")} />
              <Stat label="Конверсії" value={overview.ga4.conversions.toLocaleString("uk-UA")} />
            </>
          ) : (
            <p className="col-span-full text-xs text-muted">GA4: немає даних або не привʼязано.</p>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="text-base font-extrabold text-ink">{value}</p>
    </div>
  );
}

function SlimUpsell({ text }: { text: string }) {
  return <Upsell compact description={text} />;
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 13a9 9 0 1 0 9-9" />
      <path d="M21 7l-9 6M21 7v5M21 7h-5" />
    </svg>
  );
}
