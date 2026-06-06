"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, scoreColor, SEVERITY_META, STATUS_META } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Pagination } from "@/components/ui/Pagination";
import { PageLoader, Spinner } from "@/components/ui/Spinner";
import type { Audit, Issue, Paginated } from "@/types/api";

const SEV_OPTIONS = [
  { value: "", label: "Усі типи" },
  { value: "CRITICAL", label: "Критичні" },
  { value: "WARNING", label: "Попередження" },
  { value: "INFO", label: "Інформаційні" },
];

export default function AuditDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAudit = useCallback(async () => {
    const { audit } = await apiFetch<{ audit: Audit }>(`/audits/${id}`);
    setAudit(audit);
    setLoading(false);
    return audit;
  }, [id]);

  // Poll while the audit is still processing.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const tick = async () => {
      const a = await loadAudit();
      if (active && (a.status === "PENDING" || a.status === "RUNNING")) {
        timer = setTimeout(tick, 2500);
      }
    };
    void tick();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadAudit]);

  if (loading) return <PageLoader />;
  if (!audit) return null;

  const inProgress = audit.status === "PENDING" || audit.status === "RUNNING";

  return (
    <div className="space-y-6">
      {/* Report header card (matches mockup) */}
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">Звіт аудиту</p>
            <h1 className="text-2xl font-extrabold">{audit.store?.name}</h1>
            <a href={audit.store?.url} target="_blank" rel="noreferrer" className="text-sm text-brand-600 hover:underline">
              {audit.store?.url}
            </a>
            <p className="mt-1 text-xs text-muted">Дата: {formatDate(audit.createdAt)}</p>
          </div>
          <div className="flex items-center gap-4">
            <Badge className={STATUS_META[audit.status]?.color}>{STATUS_META[audit.status]?.label}</Badge>
            <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-brand-50">
              {inProgress ? (
                <Spinner className="h-7 w-7" />
              ) : (
                <div className="text-center">
                  <span className={`block text-2xl font-extrabold leading-none ${scoreColor(audit.score)}`}>
                    {audit.score ?? "—"}
                  </span>
                  <span className="text-[10px] text-muted">/100</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {audit.status === "FAILED" && audit.errorMessage && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {audit.errorMessage}
          </div>
        )}

        {!inProgress && audit.status === "COMPLETED" && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric label="Критичні" value={audit.criticalCount} cls="text-red-600 bg-red-50" />
            <Metric label="Попередження" value={audit.warningCount} cls="text-amber-600 bg-amber-50" />
            <Metric label="Інформаційні" value={audit.infoCount} cls="text-blue-600 bg-blue-50" />
            <Metric label="Сторінок" value={audit.pagesTotal} cls="text-slate-600 bg-slate-100" />
          </div>
        )}
      </div>

      {inProgress ? (
        <div className="card flex items-center gap-3 p-6">
          <Spinner />
          <p className="text-sm font-medium text-muted">
            Аудит виконується… сторінка оновиться автоматично.
          </p>
        </div>
      ) : (
        audit.status === "COMPLETED" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <IssuesPanel auditId={audit.id} />
            <TelegramPanel auditId={audit.id} />
          </div>
        )
      )}
    </div>
  );
}

function Metric({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={`rounded-xl px-4 py-3 ${cls}`}>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-xs font-semibold opacity-80">{label}</p>
    </div>
  );
}

function IssuesPanel({ auditId }: { auditId: string }) {
  const [data, setData] = useState<Paginated<Issue> | null>(null);
  const [severity, setSeverity] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<Paginated<Issue>>(`/audits/${auditId}/issues`, {
        params: { page, pageSize: 8, severity: severity || undefined },
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [auditId, page, severity]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(issue: Issue, status: Issue["status"]) {
    await apiFetch(`/audits/issues/${issue.id}`, { method: "PATCH", body: { status } });
    load();
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-base font-extrabold">Знайдені проблеми</h2>
        <Select
          options={SEV_OPTIONS}
          value={severity}
          onChange={(e) => {
            setSeverity(e.target.value);
            setPage(1);
          }}
          className="h-9"
        />
      </div>

      {loading ? (
        <div className="py-10">
          <PageLoader />
        </div>
      ) : !data || data.data.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">Проблем не знайдено 🎉</p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {data.data.map((issue) => (
              <li key={issue.id} className="px-5 py-3.5">
                <div className="flex items-start gap-3">
                  <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${SEVERITY_META[issue.severity]?.dot}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge className={SEVERITY_META[issue.severity]?.color}>
                        {SEVERITY_META[issue.severity]?.label}
                      </Badge>
                      {issue.status !== "OPEN" && (
                        <span className="text-xs text-muted">
                          {issue.status === "FIXED" ? "✅ виправлено" : "🚫 ігнор"}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-ink">{issue.message}</p>
                    <p className="truncate text-xs text-muted">{issue.pageUrl}</p>
                  </div>
                  <div className="flex flex-none gap-1">
                    <button
                      onClick={() => setStatus(issue, issue.status === "FIXED" ? "OPEN" : "FIXED")}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-50"
                      title="Виправлено"
                    >
                      ✓
                    </button>
                    <button
                      onClick={() => setStatus(issue, issue.status === "IGNORED" ? "OPEN" : "IGNORED")}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-slate-100"
                      title="Ігнорувати"
                    >
                      🚫
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-4">
            <Pagination meta={data.meta} onPage={setPage} />
          </div>
        </>
      )}
    </div>
  );
}

function TelegramPanel({ auditId }: { auditId: string }) {
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "pending" | "error">("idle");
  const [message, setMessage] = useState("");

  async function send() {
    if (!contact.trim()) return;
    setStatus("sending");
    setMessage("");
    try {
      const res = await apiFetch<{ status: string; instruction?: string }>("/telegram/send", {
        method: "POST",
        body: { auditId, contact: contact.trim() },
      });
      if (res.status === "SENT") {
        setStatus("sent");
        setMessage("Звіт надіслано у Telegram ✓");
      } else {
        setStatus("pending");
        setMessage(res.instruction || "Звіт у черзі на відправку");
      }
    } catch (e) {
      setStatus("error");
      setMessage(e instanceof ApiError ? e.message : "Помилка відправки");
    }
  }

  return (
    <div className="card h-fit p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path d="M21.7 3.3 2.9 10.6c-1.1.4-1 1.3-.2 1.6l4.8 1.5 1.8 5.7c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8L22.9 4.5c.3-1.2-.5-1.7-1.2-1.2Z" />
          </svg>
        </span>
        <h3 className="text-base font-extrabold">Надіслати у Telegram</h3>
      </div>
      <p className="mt-2 text-sm text-muted">Вкажіть ваш нікнейм або номер телефону</p>

      <input
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && send()}
        placeholder="@username або +380XXXXXXXXX"
        className="input-base mt-3 h-12"
      />
      <Button onClick={send} loading={status === "sending"} className="mt-3 w-full">
        Надіслати звіт
      </Button>

      {message && (
        <p
          className={`mt-3 text-sm font-medium ${
            status === "error" ? "text-red-500" : status === "sent" ? "text-emerald-600" : "text-amber-600"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
