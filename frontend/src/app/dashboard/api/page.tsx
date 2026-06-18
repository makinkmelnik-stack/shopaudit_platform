"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, formatDate } from "@/lib/utils";
import { roleToPlanId, planHasApi } from "@/lib/plans";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Upsell } from "@/components/ui/Upsell";
import { SkeletonTableRows } from "@/components/ui/Spinner";
import type { ApiKey } from "@/types/api";

export default function ApiPage() {
  const { user } = useAuth();
  const allowed = user ? planHasApi(roleToPlanId(user.role)) : false;

  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey | null>(null);

  const load = useCallback(async () => {
    const { keys } = await apiFetch<{ keys: ApiKey[] }>("/api-keys");
    setKeys(keys);
  }, []);

  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  async function confirmRevoke(key: ApiKey) {
    await apiFetch(`/api-keys/${key.id}`, { method: "DELETE" });
    setKeyToRevoke(null);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">REST API</h1>
          <p className="text-sm text-muted">
            Програмний доступ і аудит за вебхуком на деплої
          </p>
        </div>
        {allowed && <Button onClick={() => setModalOpen(true)}>+ Новий ключ</Button>}
      </div>

      {!allowed ? (
        <UpsellCard />
      ) : keys === null ? (
        <SkeletonTableRows rows={3} cols={5} />
      ) : (
        <>
          <KeysTable keys={keys} onRevoke={setKeyToRevoke} />
          <DocsCard />
        </>
      )}

      <ConfirmModal
        open={keyToRevoke !== null}
        title="Відкликати API-ключ"
        message={`Відкликати ключ «${keyToRevoke?.name}»? Інтеграції, що його використовують, перестануть працювати.`}
        confirmLabel="Відкликати"
        dangerous
        onClose={() => setKeyToRevoke(null)}
        onConfirm={() => { if (keyToRevoke) void confirmRevoke(keyToRevoke); }}
      />

      <CreateKeyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={load}
      />
    </div>
  );
}

function KeysTable({ keys, onRevoke }: { keys: ApiKey[]; onRevoke: (k: ApiKey) => void }) {
  if (keys.length === 0) {
    return (
      <div className="card p-5 text-sm text-muted">
        Ключів ще немає. Створіть перший, щоб викликати API з CI/CD або власних скриптів.
      </div>
    );
  }
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-line bg-surface/60 text-left text-xs font-semibold text-muted">
            <th className="px-5 py-3">Назва</th>
            <th className="px-3 py-3">Ключ</th>
            <th className="px-3 py-3">Останнє використання</th>
            <th className="px-3 py-3">Створено</th>
            <th className="px-5 py-3 text-right">Дія</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {keys.map((k) => (
            <tr key={k.id} className={cn(k.revokedAt && "opacity-50")}>
              <td className="px-5 py-3.5 font-semibold">{k.name}</td>
              <td className="px-3 py-3.5">
                <code className="rounded bg-surface px-1.5 py-0.5 text-xs">{k.prefix}…</code>
              </td>
              <td className="px-3 py-3.5 text-xs text-muted">
                {k.lastUsedAt ? formatDate(k.lastUsedAt) : "ніколи"}
              </td>
              <td className="px-3 py-3.5 text-xs text-muted">{formatDate(k.createdAt)}</td>
              <td className="px-5 py-3.5 text-right">
                {k.revokedAt ? (
                  <span className="text-xs font-semibold text-muted">відкликано</span>
                ) : (
                  <button
                    onClick={() => onRevoke(k)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/15"
                  >
                    Відкликати
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function CreateKeyModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCreatedKey(null);
      setError(null);
      setCopied(false);
    }
  }, [open]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ key: string }>("/api-keys", {
        method: "POST",
        body: { name },
      });
      setCreatedKey(res.key);
      await onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка створення");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!createdKey) return;
    await navigator.clipboard.writeText(createdKey).catch(() => undefined);
    setCopied(true);
  }

  return (
    <Modal open={open} onClose={onClose} title={createdKey ? "Ключ створено" : "Новий API-ключ"}>
      {createdKey ? (
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Скопіюйте ключ зараз — він <b className="text-ink">показується лише один раз</b> і не
            зберігається на сервері у відкритому вигляді.
          </p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-xl border border-line bg-surface px-3 py-2.5 text-xs">
              {createdKey}
            </code>
            <Button variant="soft" className="h-9 flex-none" onClick={copy}>
              {copied ? "✓" : "Копіювати"}
            </Button>
          </div>
          <Button onClick={onClose} className="w-full">
            Готово
          </Button>
        </div>
      ) : (
        <form onSubmit={create} className="space-y-4">
          <Input
            label="Назва ключа"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="CI deploy hook"
            required
          />
          {error && <p className="text-sm font-medium text-red-500">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={loading}>
              Створити
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function DocsCard() {
  const base =
    (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
  return (
    <div className="card space-y-4 p-5">
      <h2 className="text-lg font-extrabold">Швидкий старт</h2>
      <p className="text-sm text-muted">
        Передавайте ключ у заголовку <code className="rounded bg-surface px-1.5 py-0.5 text-xs">Authorization: Bearer sa_live_…</code>{" "}
        (або <code className="rounded bg-surface px-1.5 py-0.5 text-xs">X-Api-Key</code>). Ліміт — 60 запитів/хв.
      </p>
      <Endpoint method="GET" path="/v1/stores" desc="Список ваших магазинів (id для скриптів)" />
      <Endpoint method="POST" path="/v1/stores/:storeId/audits" desc="Запустити аудит — вебхук на деплої (202 + id)" />
      <Endpoint method="GET" path="/v1/audits/:id" desc="Статус і результат аудиту (поллінг)" />
      <div>
        <p className="mb-1.5 text-xs font-semibold text-muted">Приклад для CI/CD (після деплою):</p>
        <pre className="overflow-x-auto rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed">
{`curl -X POST ${base}/v1/stores/STORE_ID/audits \\
  -H "Authorization: Bearer sa_live_…"`}
        </pre>
      </div>
    </div>
  );
}

function Endpoint({ method, path, desc }: { method: string; path: string; desc: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span
        className={cn(
          "rounded-md px-2 py-0.5 text-[11px] font-extrabold",
          method === "GET"
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            : "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
        )}
      >
        {method}
      </span>
      <code className="text-xs font-semibold">{path}</code>
      <span className="text-xs text-muted">— {desc}</span>
    </div>
  );
}

function UpsellCard() {
  return (
    <Upsell
      title="REST API — у тарифі Premium"
      description="API-ключі, програмний запуск аудитів і вебхук на деплої — інтегруйте SellFix у CI/CD ваших магазинів."
      icon={
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13 5l-2 14" />
        </svg>
      }
    />
  );
}
