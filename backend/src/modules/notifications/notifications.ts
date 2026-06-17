/**
 * Slack / Discord webhook delivery (Phase 3, last item). Pure builders +
 * transition logic are unit-tested; `sendWebhook` does the network POST.
 */
import axios from "axios";
import type { MonitorState, MonitorType, NotificationType } from "@prisma/client";

export type WebhookPayload = Record<string, unknown>;

const MONITOR_LABELS: Record<MonitorType, string> = {
  UPTIME: "Доступність",
  SSL: "SSL-сертифікат",
  DOMAIN: "Домен",
  SITEMAP: "Sitemap",
};

const STATE_EMOJI: Record<MonitorState, string> = {
  OK: "✅",
  WARNING: "⚠️",
  DOWN: "🔴",
  UNKNOWN: "❔",
};

/**
 * Alert only on meaningful transitions: a monitor becoming unhealthy
 * (→ DOWN/WARNING from a better state) or recovering (→ OK from DOWN/WARNING).
 */
export function shouldAlert(prev: MonitorState, next: MonitorState): boolean {
  if (prev === next) return false;
  const bad = (s: MonitorState) => s === "DOWN" || s === "WARNING";
  if (bad(next) && !bad(prev)) return true; // became unhealthy
  if (next === "OK" && bad(prev)) return true; // recovered
  return false;
}

export interface MonitorAlert {
  storeName: string;
  storeUrl: string;
  monitorType: MonitorType;
  state: MonitorState;
  message: string;
}

export function buildMonitorPayload(channel: NotificationType, a: MonitorAlert): WebhookPayload {
  const text =
    `${STATE_EMOJI[a.state]} ShopAudit · ${a.storeName}\n` +
    `${MONITOR_LABELS[a.monitorType]} — ${a.message}\n` +
    a.storeUrl;
  return channel === "DISCORD" ? { content: text } : { text };
}

export interface AuditAlert {
  storeName: string;
  score: number | null;
  grade: string | null;
  critical: number;
  warning: number;
  info: number;
  reportUrl?: string;
}

export function buildAuditPayload(channel: NotificationType, a: AuditAlert): WebhookPayload {
  const lines = [
    `📋 ShopAudit · ${a.storeName}`,
    `Оцінка: ${a.score ?? "—"}/100 (${a.grade ?? "—"}) · 🔴 ${a.critical} · ⚠️ ${a.warning} · ℹ️ ${a.info}`,
  ];
  if (a.reportUrl) lines.push(a.reportUrl);
  const text = lines.join("\n");
  return channel === "DISCORD" ? { content: text } : { text };
}

export function buildTestPayload(channel: NotificationType): WebhookPayload {
  const text = "✅ ShopAudit · тестове повідомлення. Сповіщення налаштовано правильно.";
  return channel === "DISCORD" ? { content: text } : { text };
}

/** POST a payload to a Slack/Discord webhook. Best-effort; returns success. */
export async function sendWebhook(webhookUrl: string, payload: WebhookPayload): Promise<boolean> {
  try {
    const resp = await axios.post(webhookUrl, payload, {
      timeout: 10_000,
      validateStatus: () => true,
      headers: { "Content-Type": "application/json" },
    });
    return resp.status >= 200 && resp.status < 300;
  } catch {
    return false;
  }
}
