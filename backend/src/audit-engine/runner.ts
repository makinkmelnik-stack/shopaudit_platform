/**
 * Orchestrates a full audit: discover → fetch (bounded concurrency) →
 * run checks → aggregate score. Returns an AuditResult (no DB side effects).
 */
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { runChecks } from "./checks";
import { scoreAudit } from "./scorer";
import {
  discoverUrls,
  fetchPage,
  checkLinkStatuses,
} from "./crawler";
import type { AuditResult, Finding } from "./types";

/** Simple bounded-concurrency map. */
async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

export interface RunOptions {
  /** Force single-page mode (used by the landing-page QuickAudit). */
  singlePage?: boolean;
  onProgress?: (done: number, total: number) => void;
}

export interface FullRun extends AuditResult {
  mode: "SITEMAP" | "SPIDER" | "SINGLE_PAGE";
}

export async function runAudit(
  baseUrl: string,
  opts: RunOptions = {}
): Promise<FullRun> {
  let urls: string[];
  let mode: FullRun["mode"];

  if (opts.singlePage) {
    urls = [baseUrl];
    mode = "SINGLE_PAGE";
  } else {
    const discovered = await discoverUrls(baseUrl);
    urls = discovered.urls;
    mode = discovered.mode;
  }

  if (urls.length === 0) {
    logger.warn("audit_no_urls", { baseUrl });
    const empty = scoreAudit([], 0);
    return { ...empty, mode };
  }

  const allFindings: Finding[] = [];
  let done = 0;

  await mapLimit(urls, env.AUDIT_CONCURRENCY, async (url) => {
    try {
      const page = await fetchPage(url);
      if (page.status >= 400 || !page.html) {
        allFindings.push({
          pageUrl: url,
          type: "broken_link",
          severity: "CRITICAL",
          message: `Сторінка повернула статус ${page.status}`,
        });
      } else {
        // Resolve a small sample of on-page links for broken-link detection.
        const linkStatuses =
          mode === "SINGLE_PAGE"
            ? await sampleLinks(page.html, url)
            : new Map<string, number>();
        allFindings.push(
          ...runChecks(
            { url, html: page.html, status: page.status, responseMs: page.responseMs },
            linkStatuses
          )
        );
      }
    } catch (err) {
      allFindings.push({
        pageUrl: url,
        type: "broken_link",
        severity: "CRITICAL",
        message: `Помилка завантаження: ${(err as Error).message}`,
      });
    } finally {
      done++;
      opts.onProgress?.(done, urls.length);
    }
  });

  const result = scoreAudit(allFindings, urls.length);
  logger.info("audit_done", {
    baseUrl,
    mode,
    pages: urls.length,
    score: result.score,
    issues: result.findings.length,
  });
  return { ...result, mode };
}

/** Extract a few internal links from HTML and resolve their statuses. */
async function sampleLinks(html: string, baseUrl: string) {
  const { load } = await import("cheerio");
  const $ = load(html);
  const links = new Set<string>();
  for (const a of $("a[href]").toArray()) {
    const href = $(a).attr("href");
    if (!href) continue;
    try {
      links.add(new URL(href, baseUrl).toString());
    } catch {
      /* ignore */
    }
    if (links.size >= 15) break;
  }
  return checkLinkStatuses([...links]);
}
