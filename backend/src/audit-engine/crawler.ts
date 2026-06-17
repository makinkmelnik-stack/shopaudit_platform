/**
 * Lightweight crawler for the demo audit engine.
 *  - fetchPage: GET one page (browser UA, no Brotli — keeps httpx-style decode safe)
 *  - discoverUrls: pull URLs from sitemap.xml, else collect internal links from homepage
 *  - checkLinkStatuses: HEAD/GET a sample of links to detect 4xx/5xx
 */
import axios, { type AxiosInstance } from "axios";
import * as cheerio from "cheerio";
import { env } from "../config/env";
import { BROWSER_HEADERS } from "../lib/http";

function makeClient(): AxiosInstance {
  return axios.create({
    timeout: env.AUDIT_REQUEST_TIMEOUT_MS,
    maxRedirects: 5,
    headers: BROWSER_HEADERS,
    // We handle non-2xx ourselves instead of throwing.
    validateStatus: () => true,
  });
}

export interface FetchedPage {
  url: string;
  status: number;
  html: string;
  responseMs: number;
  /** Lower-cased response headers. */
  headers: Record<string, string>;
  /** How many redirects axios followed before the final response. */
  redirectCount: number;
}

/** Normalise axios headers into a plain lower-cased string map. */
function normalizeHeaders(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (v != null) out[k.toLowerCase()] = Array.isArray(v) ? v.join(", ") : String(v);
    }
  }
  return out;
}

export async function fetchPage(url: string): Promise<FetchedPage> {
  const client = makeClient();
  const started = Date.now();
  const resp = await client.get(url);
  // axios uses `follow-redirects`, which tracks the count on the request object.
  const redirectCount =
    (resp.request?._redirectable?._redirectCount as number | undefined) ??
    (resp.request?.res?.responseUrl && resp.request.res.responseUrl !== url ? 1 : 0);
  return {
    url: resp.request?.res?.responseUrl ?? url,
    status: resp.status,
    html: typeof resp.data === "string" ? resp.data : "",
    responseMs: Date.now() - started,
    headers: normalizeHeaders(resp.headers),
    redirectCount,
  };
}

function normalizeBase(raw: string): { origin: string; host: string } {
  const u = new URL(raw);
  return { origin: u.origin, host: u.host.replace(/^www\./, "") };
}

/** Try sitemap.xml; fall back to homepage internal links. Capped at maxPages. */
export async function discoverUrls(
  baseUrl: string,
  maxPages = env.AUDIT_MAX_PAGES
): Promise<{ urls: string[]; mode: "SITEMAP" | "SPIDER" }> {
  const client = makeClient();
  const { origin, host } = normalizeBase(baseUrl);

  // 1) sitemap.xml
  try {
    const resp = await client.get(`${origin}/sitemap.xml`);
    if (resp.status === 200 && typeof resp.data === "string") {
      const $ = cheerio.load(resp.data, { xmlMode: true });
      const locs = $("url > loc")
        .toArray()
        .map((el) => $(el).text().trim())
        .filter(Boolean);
      if (locs.length > 0) {
        return { urls: locs.slice(0, maxPages), mode: "SITEMAP" };
      }
    }
  } catch {
    /* fall through to spider */
  }

  // 2) spider homepage links
  const home = await client.get(baseUrl);
  const urls = new Set<string>([baseUrl]);
  if (typeof home.data === "string") {
    const $ = cheerio.load(home.data);
    for (const a of $("a[href]").toArray()) {
      const href = $(a).attr("href");
      if (!href) continue;
      try {
        const abs = new URL(href, baseUrl);
        if (abs.host.replace(/^www\./, "") === host) {
          abs.hash = "";
          urls.add(abs.toString());
        }
      } catch {
        /* ignore malformed href */
      }
      if (urls.size >= maxPages) break;
    }
  }
  return { urls: [...urls].slice(0, maxPages), mode: "SPIDER" };
}

/** Resolve HTTP status of a sample of links (cap to avoid hammering). */
export async function checkLinkStatuses(
  links: string[],
  sample = 15
): Promise<Map<string, number>> {
  const client = makeClient();
  const result = new Map<string, number>();
  const subset = links.slice(0, sample);
  await Promise.all(
    subset.map(async (link) => {
      try {
        const resp = await client.head(link);
        // Some servers reject HEAD — retry with GET.
        result.set(link, resp.status >= 400 ? (await client.get(link)).status : resp.status);
      } catch {
        result.set(link, 0); // network error — not counted as 4xx/5xx
      }
    })
  );
  return result;
}

/** HEAD a sample of URLs and return their byte sizes from `content-length`. */
export async function headContentLengths(
  urls: string[],
  sample = 24
): Promise<Map<string, number>> {
  const client = makeClient();
  const result = new Map<string, number>();
  const subset = urls.slice(0, sample);
  await Promise.all(
    subset.map(async (u) => {
      try {
        const resp = await client.head(u);
        const len = Number(resp.headers["content-length"]);
        if (Number.isFinite(len) && len > 0) result.set(u, len);
      } catch {
        /* unreachable image — ignore */
      }
    })
  );
  return result;
}

export { normalizeBase };
