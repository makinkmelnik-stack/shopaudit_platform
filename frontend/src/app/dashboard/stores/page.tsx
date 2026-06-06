"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import type { Paginated, Store } from "@/types/api";

export default function StoresPage() {
  const router = useRouter();
  const [data, setData] = useState<Paginated<Store> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Store | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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
      alert(e instanceof ApiError ? e.message : "Помилка запуску");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(store: Store) {
    if (!confirm(`Видалити магазин «${store.name}»?`)) return;
    await apiFetch(`/stores/${store.id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Магазини</h1>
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
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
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
        <PageLoader />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Магазинів не знайдено"
          hint="Додайте перший магазин, щоб запустити аудит"
          action={
            <Button onClick={() => setModalOpen(true)} variant="soft">
              + Додати магазин
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.data.map((store) => (
              <div key={store.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-extrabold">{store.name}</h3>
                    <a href={store.url} target="_blank" rel="noreferrer" className="truncate text-sm text-brand-600 hover:underline">
                      {store.url}
                    </a>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-muted">
                    {store._count?.audits ?? 0} аудитів
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted">Створено {formatDate(store.createdAt)}</p>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => runAudit(store)} loading={busyId === store.id} className="h-9 flex-1">
                    ▶ Запустити аудит
                  </Button>
                  <Button
                    variant="soft"
                    className="h-9"
                    onClick={() => {
                      setEditing(store);
                      setModalOpen(true);
                    }}
                  >
                    ✎
                  </Button>
                  <Button variant="ghost" className="h-9 text-red-500" onClick={() => remove(store)}>
                    🗑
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
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          load();
        }}
      />
    </div>
  );
}

function StoreModal({
  open,
  store,
  onClose,
  onSaved,
}: {
  open: boolean;
  store: Store | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [sitemapUrl, setSitemapUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setName(store?.name ?? "");
      setUrl(store?.url ?? "");
      setSitemapUrl(store?.sitemapUrl ?? "");
      setError(null);
    }
  }, [open, store]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body = { name, url, sitemapUrl: sitemapUrl || undefined };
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
