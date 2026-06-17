/**
 * Plan catalog — mirrors backend `config/plans.ts` (Part 4 of the strategy).
 * Used by the pricing matrix + tier cards and to surface the user's limits.
 * Keep field semantics in sync with the backend source of truth.
 */
import type { Role } from "@/types/api";

export type PlanId = "free" | "basic" | "standard" | "premium";

export interface Plan {
  id: PlanId;
  name: string;
  emoji: string;
  priceUsd: number;
  priceUah: number;
  tagline: string;
  popular?: boolean;
  limitsLine: string; // short "magazines / products / schedule" summary
  highlights: string[]; // what unlocks at this tier
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    emoji: "🆓",
    priceUsd: 0,
    priceUah: 0,
    tagline: "Один магазин, ручні аудити",
    limitsLine: "1 магазин · 500 товарів · 5 аудитів/міс",
    highlights: [
      "8 базових перевірок карток",
      "Alt, H1, viewport, HTTPS, Open Graph",
      "Telegram-звіт, CSV-експорт",
    ],
  },
  {
    id: "basic",
    name: "Basic",
    emoji: "💼",
    priceUsd: 12,
    priceUah: 490,
    tagline: "Технічні перевірки + моніторинг",
    limitsLine: "3 магазини · 10 000 товарів · розклад щотижня",
    highlights: [
      "Indexability, canonical, redirects",
      "Sitemap, broken links, gzip, thin content",
      "Моніторинг: uptime, SSL, домен",
    ],
  },
  {
    id: "standard",
    name: "Standard",
    emoji: "⭐",
    priceUsd: 29,
    priceUah: 1190,
    tagline: "Глибокий аналіз для зростання",
    popular: true,
    limitsLine: "15 магазинів · 100 000 товарів · розклад щодня",
    highlights: [
      "Детекція змін (ціна / мета / контент)",
      "PageSpeed / mobile, повна schema.org",
      "GA4 / GSC, Slack / Discord",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    emoji: "🚀",
    priceUsd: 69,
    priceUah: 2790,
    tagline: "Платформа для агенцій",
    limitsLine: "50 магазинів · 500 000 товарів · кожні 12 год",
    highlights: [
      "Shopify / WooCommerce API",
      "White-label (домен, лого, листи)",
      "REST API з ключами, ролі команди",
    ],
  },
];

export const PLAN_BY_ID: Record<PlanId, Plan> = Object.fromEntries(
  PLANS.map((p) => [p.id, p])
) as Record<PlanId, Plan>;

/** Map the auth role to a commercial plan id (mirror of backend `roleToPlan`). */
export function roleToPlanId(role: Role): PlanId {
  switch (role) {
    case "PRO":
      return "standard";
    case "AGENCY":
    case "ADMIN":
      return "premium";
    default:
      return "free";
  }
}

/** Monitoring (uptime/SSL/domain/sitemap) is available from Basic upward. */
export function planHasMonitoring(id: PlanId): boolean {
  return id !== "free";
}

/** Change detection (price/meta/content diff) is available from Standard upward. */
export function planHasChangeDetection(id: PlanId): boolean {
  return id === "standard" || id === "premium";
}

/** PageSpeed / Core Web Vitals + image-size analysis — Standard upward. */
export function planHasPageSpeed(id: PlanId): boolean {
  return id === "standard" || id === "premium";
}

/** GA4 / GSC analytics integrations — Standard upward. */
export function planHasAnalytics(id: PlanId): boolean {
  return id === "standard" || id === "premium";
}

/** REST API + webhook audits — Premium only. */
export function planHasApi(id: PlanId): boolean {
  return id === "premium";
}

/** White-label (brand profile + shared branded reports) — Premium only. */
export function planHasWhiteLabel(id: PlanId): boolean {
  return id === "premium";
}

/** Team workspaces (invite members as owner) — Premium only. */
export function planHasTeam(id: PlanId): boolean {
  return id === "premium";
}

/** Feature-comparison matrix rows (Part 4 "що де відкривається"). */
export interface MatrixRow {
  label: string;
  cells: Record<PlanId, string | boolean>;
}

export const MATRIX: MatrixRow[] = [
  {
    label: "Базові перевірки карток + alt / H1 / OG / viewport / HTTPS",
    cells: { free: true, basic: true, standard: true, premium: true },
  },
  {
    label: "Збереження звітів + Telegram",
    cells: { free: true, basic: true, standard: true, premium: true },
  },
  {
    label: "Indexability / canonical / redirects / broken links",
    cells: { free: false, basic: true, standard: true, premium: true },
  },
  {
    label: "Sitemap-валідація · gzip · thin content",
    cells: { free: false, basic: true, standard: true, premium: true },
  },
  {
    label: "Моніторинг uptime / SSL / домен",
    cells: { free: false, basic: true, standard: true, premium: true },
  },
  {
    label: "Розклад аудитів",
    cells: { free: "—", basic: "щотижня", standard: "щодня", premium: "12 год + webhook" },
  },
  {
    label: "Детекція змін (ціна / мета / контент)",
    cells: { free: false, basic: false, standard: true, premium: true },
  },
  {
    label: "PageSpeed / mobile · повна schema.org · hreflang",
    cells: { free: false, basic: false, standard: true, premium: true },
  },
  {
    label: "GA4 / GSC · Slack / Discord",
    cells: { free: false, basic: false, standard: true, premium: true },
  },
  {
    label: "Shopify / WooCommerce API",
    cells: { free: false, basic: false, standard: false, premium: true },
  },
  {
    label: "White-label · REST API · ролі команди",
    cells: { free: false, basic: false, standard: false, premium: true },
  },
  {
    label: "Магазини / товари",
    cells: { free: "1 / 500", basic: "3 / 10k", standard: "15 / 100k", premium: "50 / 500k" },
  },
];
