"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { scoreColor, SEVERITY_META } from "@/lib/utils";
import type { QuickAuditResult } from "@/types/api";

const FEATURES = ["SEO аудит", "Технічний аудит", "Контент аналіз", "Швидка оцінка"];

export function QuickAuditWidget() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuickAuditResult | null>(null);

  async function run() {
    const value = url.trim();
    if (!value) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { result } = await apiFetch<{ result: QuickAuditResult }>(
        "/audits/quick",
        { method: "POST", body: { url: value }, auth: false }
      );
      setResult(result);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Не вдалося виконати перевірку");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-9 animate-fadeUp">
      <label className="mb-3 block text-left text-sm font-bold text-ink">
        Вставте адресу вашого сайту
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" strokeLinecap="round">
              <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5" />
              <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5" />
            </svg>
          </span>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            type="url"
            inputMode="url"
            placeholder="https://example.com"
            className="input-base h-14 pl-11"
          />
        </div>
        <button className="btn-primary h-14 px-7" onClick={run} disabled={loading}>
          {loading ? "Перевіряємо…" : "Почати перевірку"}
        </button>
      </div>

      {/* Feature pills */}
      <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-3">
        {FEATURES.map((f) => (
          <span key={f} className="flex items-center gap-2 text-sm font-semibold text-muted">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-brand-600" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M8.5 12.2 11 14.7l4.5-5" />
            </svg>
            {f}
          </span>
        ))}
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {result && <QuickResultCard result={result} />}
    </div>
  );
}

function QuickResultCard({ result }: { result: QuickAuditResult }) {
  return (
    <div className="card mt-8 animate-fadeUp p-6 text-left sm:p-7">
      <div className="flex items-center gap-5">
        <div className="grid h-20 w-20 flex-none place-items-center rounded-full border-4 border-brand-50">
          <span className={`text-2xl font-extrabold ${scoreColor(result.score)}`}>
            {result.score}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted">Оцінка сайту</p>
          <p className="truncate text-lg font-extrabold">{result.url}</p>
          <p className={`text-sm font-bold ${scoreColor(result.score)}`}>{result.grade}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Критичні" value={result.criticalCount} cls="text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400" />
        <Stat label="Попередження" value={result.warningCount} cls="text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400" />
        <Stat label="Інфо" value={result.infoCount} cls="text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400" />
      </div>

      {result.summary.length > 0 && (
        <ul className="mt-5 space-y-2">
          {result.summary.slice(0, 6).map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${SEVERITY_META[f.severity]?.dot}`} />
              <span className="text-muted">{f.message}</span>
            </li>
          ))}
        </ul>
      )}

      <a href="/register" className="btn-soft mt-6 w-full">
        Зберегти звіт та переглянути всі деталі →
      </a>
    </div>
  );
}

function Stat({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={`rounded-xl px-3 py-3 text-center ${cls}`}>
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-xs font-semibold opacity-80">{label}</p>
    </div>
  );
}
