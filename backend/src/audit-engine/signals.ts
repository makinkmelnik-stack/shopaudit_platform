/**
 * Change detection (Phase 3): capture a compact fingerprint of each page, then
 * diff the current audit against the previous one. Pure functions — unit tested.
 */
import crypto from "node:crypto";
import * as cheerio from "cheerio";

export interface PageSignals {
  url: string;
  title: string | null;
  metaDesc: string | null;
  h1: string | null;
  price: string | null;
  contentHash: string; // sha1 of normalised visible text
}

export type ChangeKind = "ADDED" | "REMOVED" | "PRICE" | "TITLE" | "META" | "CONTENT";

export interface PageChange {
  url: string;
  kind: ChangeKind;
  oldValue: string | null;
  newValue: string | null;
}

function norm(s: string | undefined | null): string | null {
  if (!s) return null;
  const t = s.replace(/\s+/g, " ").trim();
  return t.length ? t : null;
}

/** Best-effort product price from JSON-LD offers, microdata or OG/meta. */
export function extractPrice($: cheerio.CheerioAPI): string | null {
  let price: string | null = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    if (price) return;
    try {
      const json = JSON.parse($(el).text());
      const nodes = Array.isArray(json) ? json : json["@graph"] ?? [json];
      for (const n of nodes) {
        const offers = n?.offers;
        const o = Array.isArray(offers) ? offers[0] : offers;
        if (o?.price != null) return void (price = String(o.price));
        if (n?.price != null) return void (price = String(n.price));
      }
    } catch {
      /* malformed JSON-LD — ignore */
    }
  });
  if (price) return price;

  const meta = $(
    'meta[itemprop="price"], meta[property="product:price:amount"], meta[property="og:price:amount"]'
  ).attr("content");
  if (meta) return norm(meta);

  const itemprop =
    $('[itemprop="price"]').attr("content") ?? $('[itemprop="price"]').first().text();
  return norm(itemprop);
}

/** Capture the comparable signals for one page. */
export function extractSignals(url: string, html: string): PageSignals {
  const $ = cheerio.load(html);
  const title = norm($("head > title").first().text());
  const metaDesc = norm($('meta[name="description"]').attr("content"));
  const h1 = norm($("h1").first().text());
  const price = extractPrice($);

  // Hash the visible text only — ignore scripts/styles so cache-busting noise
  // doesn't register as a content change.
  $("script, style, noscript").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  const contentHash = crypto.createHash("sha1").update(text).digest("hex");

  return { url, title, metaDesc, h1, price, contentHash };
}

/**
 * Diff previous vs current page signals into a flat change list.
 * Reports the most specific change (price/title/meta); falls back to a generic
 * CONTENT change only when the visible text moved but no tracked field did.
 */
export function diffSnapshots(prev: PageSignals[], curr: PageSignals[]): PageChange[] {
  const prevByUrl = new Map(prev.map((s) => [s.url, s]));
  const currUrls = new Set(curr.map((s) => s.url));
  const changes: PageChange[] = [];

  for (const c of curr) {
    const p = prevByUrl.get(c.url);
    if (!p) {
      changes.push({ url: c.url, kind: "ADDED", oldValue: null, newValue: c.title });
      continue;
    }
    let specific = false;
    if ((p.price ?? null) !== (c.price ?? null)) {
      changes.push({ url: c.url, kind: "PRICE", oldValue: p.price, newValue: c.price });
      specific = true;
    }
    if ((p.title ?? null) !== (c.title ?? null)) {
      changes.push({ url: c.url, kind: "TITLE", oldValue: p.title, newValue: c.title });
      specific = true;
    }
    if ((p.metaDesc ?? null) !== (c.metaDesc ?? null)) {
      changes.push({ url: c.url, kind: "META", oldValue: p.metaDesc, newValue: c.metaDesc });
      specific = true;
    }
    if (!specific && p.contentHash !== c.contentHash) {
      changes.push({ url: c.url, kind: "CONTENT", oldValue: null, newValue: null });
    }
  }

  for (const p of prev) {
    if (!currUrls.has(p.url)) {
      changes.push({ url: p.url, kind: "REMOVED", oldValue: p.title, newValue: null });
    }
  }

  return changes;
}
