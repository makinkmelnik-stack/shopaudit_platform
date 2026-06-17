/**
 * Commercial plan catalog — the single source of truth for tier limits,
 * feature flags and which audit checks each tier unlocks (Part 4 of the
 * product strategy). The frontend mirrors this file in `lib/plans.ts`.
 *
 * The DB `Role` enum (FREE/PRO/AGENCY/ADMIN) is the auth identity; the
 * commercial plan is derived from it via `roleToPlan` so we don't need a
 * destructive enum migration. Aligning the enum to the four plan ids is a
 * recommended Phase-4 follow-up.
 */
import type { Role } from "@prisma/client";

export type PlanId = "free" | "basic" | "standard" | "premium";

export type ScheduleFrequency = "none" | "weekly" | "daily" | "12h";

export interface PlanLimits {
  /** -1 = unlimited */
  maxStores: number;
  maxProductsPerStore: number;
  maxAuditsPerMonth: number;
  retentionDays: number;
  scheduleFrequency: ScheduleFrequency;
}

export interface PlanFeatures {
  monitoring: boolean; // uptime / SSL / domain expiry
  changeDetection: boolean; // price / meta / content diff
  pageSpeed: boolean; // PSI / Core Web Vitals + mobile
  analyticsIntegrations: boolean; // GA4 / GSC, Slack / Discord
  apiAccess: boolean; // REST API + Shopify/WooCommerce
  whiteLabel: boolean; // own domain, logo, branded emails
  teamRoles: boolean;
}

export interface Plan {
  id: PlanId;
  name: string;
  priceUsd: number;
  priceUah: number;
  tagline: string;
  popular?: boolean;
  limits: PlanLimits;
  features: PlanFeatures;
}

const NO_FEATURES: PlanFeatures = {
  monitoring: false,
  changeDetection: false,
  pageSpeed: false,
  analyticsIntegrations: false,
  apiAccess: false,
  whiteLabel: false,
  teamRoles: false,
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    priceUsd: 0,
    priceUah: 0,
    tagline: "Один магазин, ручні аудити",
    limits: {
      maxStores: 1,
      maxProductsPerStore: 500,
      maxAuditsPerMonth: 5,
      retentionDays: 30,
      scheduleFrequency: "none",
    },
    features: { ...NO_FEATURES },
  },
  basic: {
    id: "basic",
    name: "Basic",
    priceUsd: 12,
    priceUah: 490,
    tagline: "Технічні перевірки + моніторинг",
    limits: {
      maxStores: 3,
      maxProductsPerStore: 10_000,
      maxAuditsPerMonth: -1,
      retentionDays: 90,
      scheduleFrequency: "weekly",
    },
    features: { ...NO_FEATURES, monitoring: true },
  },
  standard: {
    id: "standard",
    name: "Standard",
    priceUsd: 29,
    priceUah: 1190,
    tagline: "Глибокий аналіз для зростаючих магазинів",
    popular: true,
    limits: {
      maxStores: 15,
      maxProductsPerStore: 100_000,
      maxAuditsPerMonth: -1,
      retentionDays: 180,
      scheduleFrequency: "daily",
    },
    features: {
      ...NO_FEATURES,
      monitoring: true,
      changeDetection: true,
      pageSpeed: true,
      analyticsIntegrations: true,
    },
  },
  premium: {
    id: "premium",
    name: "Premium",
    priceUsd: 69,
    priceUah: 2790,
    tagline: "Платформа для агенцій",
    limits: {
      maxStores: 50,
      maxProductsPerStore: 500_000,
      maxAuditsPerMonth: -1,
      retentionDays: 365,
      scheduleFrequency: "12h",
    },
    features: {
      monitoring: true,
      changeDetection: true,
      pageSpeed: true,
      analyticsIntegrations: true,
      apiAccess: true,
      whiteLabel: true,
      teamRoles: true,
    },
  },
};

/** Ordered low → high for rank comparisons. */
export const PLAN_ORDER: PlanId[] = ["free", "basic", "standard", "premium"];

export function planRank(id: PlanId): number {
  return PLAN_ORDER.indexOf(id);
}

/** Map the DB auth role to a commercial plan (ADMIN gets the top tier). */
export function roleToPlan(role: Role): Plan {
  switch (role) {
    case "PRO":
      return PLANS.standard;
    case "AGENCY":
      return PLANS.premium;
    case "ADMIN":
      return PLANS.premium;
    case "FREE":
    default:
      return PLANS.free;
  }
}

/**
 * Minimum plan that unlocks each audit-check type in the report. Checks not
 * listed here are available on every plan (the public/Free baseline). The
 * engine always computes every finding; gating decides what is revealed vs.
 * shown as a locked upsell.
 */
export const CHECK_MIN_PLAN: Record<string, PlanId> = {
  // Basic — technical SEO + crawl health
  missing_canonical: "basic",
  noindex_page: "basic",
  redirect_chain: "basic",
  broken_link: "basic",
  no_compression: "basic",
  thin_content: "basic",
  // Standard — deep / commerce analysis
  incomplete_product_schema: "standard",
  hreflang_issue: "standard",
  large_image: "standard",
};

export function minPlanForCheck(type: string): PlanId {
  return CHECK_MIN_PLAN[type] ?? "free";
}

/** Does `plan` unlock the given check type? */
export function planUnlocksCheck(plan: PlanId, type: string): boolean {
  return planRank(plan) >= planRank(minPlanForCheck(type));
}

export const isUnlimited = (n: number) => n < 0;
