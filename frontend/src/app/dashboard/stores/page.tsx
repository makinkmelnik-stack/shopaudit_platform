"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { roleToPlanId, planHasApi } from "@/lib/plans";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Select } from "@/components/ui/Select";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonStoreCards } from "@/components/ui/Spinner";
import type { Paginated, Store, StorePlatform } from "@/types/api";

const PLATFORM_LABELS: Record<StorePlatform, string> = {
  NONE: "Без платформи (sitemap)",
  SHOPIFY: "Shopify",
  WOOCOMMERCE: "WooCommerce",
};

export default function StoresPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isPremium = user ? planHasApi(roleToPlanId(user.role)) : false;
  const [data, setData] = useState<Paginated<Store> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Store | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [storeToDelete, setStoreToDelete] = useState<Store | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<Paginated<Store>>("/stores", {
        params: { page, pageSize: 8, search },
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  // Debounced reload on search/page change.
  useEffect(() => {
    const t = setTimeout(load, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  async function runAudit(store: Store) {
    setBusyId(store.id);
    try {
      const { audit } = await apiFetch<{ audit: { id: string } }>("/audits", {
        method: "POST",
        body: { storeId: store.id },
      });
      router.push(`/dashboard/audits/${audit.id}`);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Помилка запуску аудиту");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete(store: Store) {
    await apiFetch(`/stores/${store.id}`, { method: "DELETE" });
    setStoreToDelete(null);
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Магазини</h1>
          <p className="text-sm text-muted">Керуйте сайтами для аудиту</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          + Додати магазин
        </Button>
      </div>

      <div className="relative max-w-sm">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4.5 w-4.5" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3-3" />
          </svg>
        </span>
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Пошук за назвою або URL…"
          className="input-base h-11 pl-10"
        />
      </div>

      {loading ? (
        <SkeletonStoreCards />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Магазинів не знайдено"
          hint="Додайте перший магазин, щоб запустити аудит"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l1-5h16l1 5M5 9v11h14V9M9 20v-6h6v6" />
            </svg>
          }
          action={
            <Button onClick={() => setModalOpen(true)} variant="soft">
              + Додати магазин
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.data.map((store, i) => (
              <div
                key={store.id}
                className="card p-5 motion-safe:animate-fadeUp"
                style={{ animationDelay: `${i * 55}ms`, animationFillMode: "both" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-extrabold">{store.name}</h3>
                    <a href={store.url} target="_blank" rel="noreferrer" className="truncate text-sm text-brand-600 hover:underline">
                      {store.url}
                    </a>
                  </div>
                  <div className="flex flex-none flex-col items-end gap-1.5">
                    <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      {store._count?.audits ?? 0} аудитів
                    </span>
                    {store.platform && store.platform !== "NONE" && (
                      <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600">
                        {PLATFORM_LABELS[store.platform]}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted">Створено {formatDate(store.createdAt)}</p>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => runAudit(store)} loading={busyId === store.id} className="h-9 flex-1">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 flex-none"><path d="M8 5.14v14l11-7-11-7z" /></svg>
                    Запустити аудит
                  </Button>
                  <Button
                    variant="soft"
                    className="h-9 w-9 p-0"
                    aria-label={`Редагувати магазин ${store.name}`}
                    onClick={() => {
                      setEditing(store);
                      setModalOpen(true);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-9 w-9 p-0 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                    aria-label={`Видалити магазин ${store.name}`}
                    onClick={() => setStoreToDelete(store)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <Pagination meta={data.meta} onPage={setPage} />
        </>
      )}

      <StoreModal
        open={modalOpen}
        store={editing}
        isPremium={isPremium}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          load();
        }}
      />
      <ConfirmModal
        open={storeToDelete !== null}
        title="Видалити магазин"
        message={`Видалити «${storeToDelete?.name}»? Всі аудити цього магазину будуть втрачені.`}
        confirmLabel="Видалити"
        dangerous
        onClose={() => setStoreToDelete(null)}
        onConfirm={() => { if (storeToDelete) void confirmDelete(storeToDelete); }}
      />
    </div>
  );
}

function StoreModal({
  open,
  store,
  isPremium,
  onClose,
  onSaved,
}: {
  open: boolean;
  store: Store | null;
  isPremium: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [sitemapUrl, setSitemapUrl] = useState("");
  const [platform, setPlatform] = useState<StorePlatform>("NONE");
  const [platformKey, setPlatformKey] = useState("");
  const [platformSecret, setPlatformSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setName(store?.name ?? "");
      setUrl(store?.url ?? "");
      setSitemapUrl(store?.sitemapUrl ?? "");
      setPlatform(store?.platform ?? "NONE");
      // Credentials are write-only — start blank; blank = keep stored value.
      setPlatformKey("");
      setPlatformSecret("");
      setError(null);
    }
  }, [open, store]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body: Record<string, unknown> = { name, url, sitemapUrl: sitemapUrl || undefined };
      if (isPremium) {
        body.platform = platform;
        // Send credentials only when entered, so editing doesn't wipe them.
        if (platformKey) body.platformKey = platformKey;
        if (platformSecret) body.platformSecret = platformSecret;
      }
      if (store) {
        await apiFetch(`/stores/${store.id}`, { method: "PATCH", body });
      } else {
        await apiFetch("/stores", { method: "POST", body });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка збереження");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={store ? "Редагувати магазин" : "Новий магазин"}>
      <form onSubmit={save} className="space-y-4">
        <Input label="Назва" value={name} onChange={(e) => setName(e.target.value)} placeholder="Мій магазин" required />
        <Input label="URL сайту" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" required />
        <Input label="Sitemap URL (необов'язково)" type="url" value={sitemapUrl} onChange={(e) => setSitemapUrl(e.target.value)} placeholder="https://example.com/sitemap.xml" />

        {isPremium && (
          <div className="space-y-3 rounded-xl border border-line bg-surface/60 p-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-ink">
                Платформа (Premium) — товари через API, глибше за sitemap
              </span>
              <Select
                options={(Object.keys(PLATFORM_LABELS) as StorePlatform[]).map((p) => ({
                  value: p,
                  label: PLATFORM_LABELS[p],
                }))}
                value={platform}
                onChange={(e) => setPlatform(e.target.value as StorePlatform)}
                className="w-full"
              />
            </label>
            {platform === "SHOPIFY" && (
              <Input
                label="Admin API token (необов'язково — без нього публічний каталог)"
                value={platformKey}
                onChange={(e) => setPlatformKey(e.target.value)}
                placeholder={store?.platform === "SHOPIFY" ? "•••• (збережено — введіть, щоб замінити)" : "shpat_…"}
              />
            )}
            {platform === "WOOCOMMERCE" && (
              <>
                <Input
                  label="Consumer key"
                  value={platformKey}
                  onChange={(e) => setPlatformKey(e.target.value)}
                  placeholder={store?.platform === "WOOCOMMERCE" ? "•••• (збережено — введіть, щоб замінити)" : "ck_…"}
                />
                <Input
                  label="Consumer secret"
                  value={platformSecret}
                  onChange={(e) => setPlatformSecret(e.target.value)}
                  placeholder={store?.platform === "WOOCOMMERCE" ? "•••• (збережено — введіть, щоб замінити)" : "cs_…"}
                />
              </>
            )}
          </div>
        )}

        {error && <p className="text-sm font-medium text-red-500">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Скасувати
          </Button>
          <Button type="submit" loading={loading}>
            Зберегти
          </Button>
        </div>
      </form>
    </Modal>
  );
}
