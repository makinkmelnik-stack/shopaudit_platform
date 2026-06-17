/**
 * Platform-API product discovery (Phase 4, Premium): pull product URLs
 * straight from Shopify / WooCommerce instead of relying on the sitemap.
 * Parsers are pure (unit-tested); fetchers do network I/O. Since the audit
 * caps at AUDIT_MAX_PAGES (default 40), a single max-size page per platform
 * (Shopify limit=250, Woo per_page=100) is sufficient.
 */
import axios from "axios";
import { env } from "../config/env";

export type PlatformId = "SHOPIFY" | "WOOCOMMERCE";

export interface PlatformStore {
  url: string;
  platform: PlatformId;
  /** Shopify Admin access token / WooCommerce consumer key (decrypted). */
  key?: string | null;
  /** WooCommerce consumer secret (decrypted). */
  secret?: string | null;
}

// ── Pure parsers ─────────────────────────────────────────────────────────────

export function shopifyProductUrl(origin: string, handle: string): string {
  return `${origin.replace(/\/$/, "")}/products/${handle}`;
}

/** Shopify `/products.json` (public) or Admin API payload → product URLs. */
export function parseShopifyProducts(data: unknown, origin: string): string[] {
  const products = (data as { products?: { handle?: string }[] })?.products ?? [];
  return products
    .filter((p) => typeof p.handle === "string" && p.handle.length > 0)
    .map((p) => shopifyProductUrl(origin, p.handle as string));
}

/** WooCommerce `wc/v3/products` payload → product permalinks. */
export function parseWooProducts(data: unknown): string[] {
  if (!Array.isArray(data)) return [];
  return (data as { permalink?: string }[])
    .map((p) => p.permalink)
    .filter((u): u is string => typeof u === "string" && /^https?:\/\//.test(u));
}

// ── Fetchers ─────────────────────────────────────────────────────────────────

async function fetchShopifyUrls(store: PlatformStore, max: number): Promise<string[]> {
  const origin = new URL(store.url).origin;
  const limit = Math.min(250, Math.max(max, 1));

  // Admin API when a token is provided (works for stores with a disabled
  // public catalog); otherwise the public products.json endpoint.
  const target = store.key
    ? `${origin}/admin/api/2024-07/products.json?limit=${limit}&fields=handle`
    : `${origin}/products.json?limit=${limit}`;

  const resp = await axios.get(target, {
    timeout: env.AUDIT_REQUEST_TIMEOUT_MS,
    validateStatus: () => true,
    headers: store.key ? { "X-Shopify-Access-Token": store.key } : undefined,
  });
  if (resp.status !== 200) {
    throw new Error(`Shopify API: статус ${resp.status}`);
  }
  return parseShopifyProducts(resp.data, origin).slice(0, max);
}

async function fetchWooUrls(store: PlatformStore, max: number): Promise<string[]> {
  if (!store.key || !store.secret) {
    throw new Error("WooCommerce: потрібні consumer key + secret");
  }
  const origin = new URL(store.url).origin;
  const perPage = Math.min(100, Math.max(max, 1));

  const resp = await axios.get(`${origin}/wp-json/wc/v3/products`, {
    timeout: env.AUDIT_REQUEST_TIMEOUT_MS,
    validateStatus: () => true,
    params: { per_page: perPage, status: "publish", _fields: "permalink" },
    auth: { username: store.key, password: store.secret },
  });
  if (resp.status !== 200) {
    throw new Error(`WooCommerce API: статус ${resp.status}`);
  }
  return parseWooProducts(resp.data).slice(0, max);
}

/**
 * Discover product URLs via the store's platform API.
 * Throws on configuration/HTTP errors — the caller falls back to sitemap.
 */
export async function discoverPlatformUrls(
  store: PlatformStore,
  max = env.AUDIT_MAX_PAGES
): Promise<string[]> {
  switch (store.platform) {
    case "SHOPIFY":
      return fetchShopifyUrls(store, max);
    case "WOOCOMMERCE":
      return fetchWooUrls(store, max);
    default:
      return [];
  }
}
