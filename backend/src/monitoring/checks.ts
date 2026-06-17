/**
 * Monitoring checks (Phase 2): uptime, SSL expiry, domain expiry, sitemap.
 * Each `run*` performs network I/O and returns a normalised MonitorResult.
 * Pure helpers (classify/parse) are exported separately for unit testing.
 */
import tls from "node:tls";
import axios from "axios";
import * as cheerio from "cheerio";
import type { MonitorState, MonitorType } from "@prisma/client";
import { env } from "../config/env";
import { BROWSER_UA } from "../lib/http";

export interface MonitorResult {
  state: MonitorState;
  message: string;
  meta?: Record<string, unknown>;
}

const DAY_MS = 86_400_000;

// ── Pure helpers (unit-tested) ───────────────────────────────────────────────

/** Whole days from `now` until `date` (negative = already past). */
export function daysUntil(date: Date, now = new Date()): number {
  return Math.floor((date.getTime() - now.getTime()) / DAY_MS);
}

/** Expiry → state: past = DOWN, within warnDays = WARNING, else OK. */
export function classifyExpiry(daysLeft: number, warnDays: number): MonitorState {
  if (daysLeft < 0) return "DOWN";
  if (daysLeft <= warnDays) return "WARNING";
  return "OK";
}

/** HTTP status → uptime state. */
export function classifyUptime(status: number): MonitorState {
  if (status >= 200 && status < 400) return "OK";
  if (status >= 400) return "DOWN";
  return "UNKNOWN"; // 0 = network error handled by caller
}

/** Pull the expiration Date from an RDAP domain response, or null. */
export function parseRdapExpiry(rdap: unknown): Date | null {
  const events = (rdap as { events?: { eventAction?: string; eventDate?: string }[] })?.events;
  if (!Array.isArray(events)) return null;
  const exp = events.find((e) => e.eventAction === "expiration" && e.eventDate);
  if (!exp?.eventDate) return null;
  const d = new Date(exp.eventDate);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Validate a sitemap XML body; returns url count + whether it is an index. */
export function validateSitemapXml(xml: string): { urlCount: number; isIndex: boolean } {
  const $ = cheerio.load(xml, { xmlMode: true });
  const urlCount = $("urlset > url > loc").length;
  const isIndex = $("sitemapindex > sitemap > loc").length > 0;
  return { urlCount, isIndex };
}

/** Reduce a hostname to its registrable domain (naive, good enough for RDAP). */
export function registrableDomain(host: string): string {
  const clean = host.replace(/^www\./, "").split(":")[0];
  const parts = clean.split(".");
  if (parts.length <= 2) return clean;
  // Handle common 2-level public suffixes (co.uk, com.ua, …).
  const twoLevel = new Set(["co", "com", "net", "org", "gov", "edu"]);
  if (twoLevel.has(parts[parts.length - 2])) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

// ── Network checks ───────────────────────────────────────────────────────────

export async function runUptimeCheck(url: string): Promise<MonitorResult> {
  const started = Date.now();
  try {
    const resp = await axios.get(url, {
      timeout: env.AUDIT_REQUEST_TIMEOUT_MS,
      maxRedirects: 5,
      validateStatus: () => true,
      headers: { "User-Agent": BROWSER_UA },
    });
    const latencyMs = Date.now() - started;
    const state = classifyUptime(resp.status);
    const meta = { status: resp.status, latencyMs };
    if (state === "OK" && latencyMs > 3000) {
      return { state: "WARNING", message: `Доступний, але повільно (${latencyMs} мс)`, meta };
    }
    if (state === "DOWN") {
      return { state, message: `Сайт повернув статус ${resp.status}`, meta };
    }
    return { state, message: `Доступний · ${latencyMs} мс`, meta };
  } catch (err) {
    return {
      state: "DOWN",
      message: `Сайт недоступний: ${(err as Error).message}`,
      meta: { latencyMs: Date.now() - started },
    };
  }
}

export async function runSslCheck(url: string): Promise<MonitorResult> {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return { state: "UNKNOWN", message: "Невірний URL для перевірки SSL" };
  }

  return new Promise<MonitorResult>((resolve) => {
    const socket = tls.connect(
      { host, port: 443, servername: host },
      () => {
        const cert = socket.getPeerCertificate();
        socket.end();
        if (!cert || !cert.valid_to) {
          resolve({ state: "UNKNOWN", message: "Не вдалося прочитати сертифікат" });
          return;
        }
        const validTo = new Date(cert.valid_to);
        const daysLeft = daysUntil(validTo);
        const state = classifyExpiry(daysLeft, env.MONITOR_SSL_WARN_DAYS);
        const meta = { validTo: validTo.toISOString(), daysLeft };
        const msg =
          daysLeft < 0
            ? "SSL-сертифікат прострочено"
            : `SSL дійсний ще ${daysLeft} дн.`;
        resolve({ state, message: msg, meta });
      }
    );
    // tls.connect does not auto-arm a timeout — set it explicitly so a hung
    // TLS handshake can't block the scheduler indefinitely.
    socket.setTimeout(env.AUDIT_REQUEST_TIMEOUT_MS);
    socket.on("error", (err) =>
      resolve({ state: "DOWN", message: `Помилка SSL: ${err.message}` })
    );
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ state: "DOWN", message: "Таймаут зʼєднання SSL" });
    });
  });
}

export async function runDomainCheck(url: string): Promise<MonitorResult> {
  let domain: string;
  try {
    domain = registrableDomain(new URL(url).hostname);
  } catch {
    return { state: "UNKNOWN", message: "Невірний URL для перевірки домену" };
  }
  try {
    const resp = await axios.get(`https://rdap.org/domain/${domain}`, {
      timeout: env.AUDIT_REQUEST_TIMEOUT_MS,
      validateStatus: () => true,
      headers: { Accept: "application/rdap+json" },
    });
    if (resp.status !== 200) {
      return { state: "UNKNOWN", message: `RDAP недоступний (${resp.status})`, meta: { domain } };
    }
    const expiry = parseRdapExpiry(resp.data);
    if (!expiry) {
      return { state: "UNKNOWN", message: "Дату закінчення домену не знайдено", meta: { domain } };
    }
    const daysLeft = daysUntil(expiry);
    const state = classifyExpiry(daysLeft, env.MONITOR_DOMAIN_WARN_DAYS);
    const msg =
      daysLeft < 0 ? "Домен прострочено" : `Домен дійсний ще ${daysLeft} дн.`;
    return { state, message: msg, meta: { domain, expiry: expiry.toISOString(), daysLeft } };
  } catch (err) {
    return { state: "UNKNOWN", message: `Помилка RDAP: ${(err as Error).message}`, meta: { domain } };
  }
}

export async function runSitemapCheck(url: string, sitemapUrl?: string | null): Promise<MonitorResult> {
  let target: string;
  try {
    target = sitemapUrl || `${new URL(url).origin}/sitemap.xml`;
  } catch {
    return { state: "UNKNOWN", message: "Невірний URL для sitemap" };
  }
  try {
    const resp = await axios.get(target, {
      timeout: env.AUDIT_REQUEST_TIMEOUT_MS,
      validateStatus: () => true,
      headers: { "User-Agent": BROWSER_UA },
    });
    if (resp.status >= 400) {
      return { state: "DOWN", message: `Sitemap недоступний (${resp.status})`, meta: { target } };
    }
    const body = typeof resp.data === "string" ? resp.data : "";
    const { urlCount, isIndex } = validateSitemapXml(body);
    if (isIndex && urlCount === 0) {
      return { state: "OK", message: "Sitemap-індекс знайдено", meta: { target, isIndex } };
    }
    if (urlCount === 0) {
      return { state: "WARNING", message: "Sitemap порожній або невалідний", meta: { target } };
    }
    return { state: "OK", message: `Sitemap валідний · ${urlCount} URL`, meta: { target, urlCount } };
  } catch (err) {
    return { state: "DOWN", message: `Помилка sitemap: ${(err as Error).message}`, meta: { target } };
  }
}

/** Dispatch a monitor run by type. */
export function runMonitorCheck(
  type: MonitorType,
  store: { url: string; sitemapUrl?: string | null }
): Promise<MonitorResult> {
  switch (type) {
    case "UPTIME":
      return runUptimeCheck(store.url);
    case "SSL":
      return runSslCheck(store.url);
    case "DOMAIN":
      return runDomainCheck(store.url);
    case "SITEMAP":
      return runSitemapCheck(store.url, store.sitemapUrl);
    default:
      return Promise.resolve({ state: "UNKNOWN", message: "Невідомий тип монітора" });
  }
}
