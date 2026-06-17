/**
 * Orchestrates a full audit: discover → fetch (bounded concurrency) →
 * run checks → aggregate score. Returns an AuditResult (no DB side effects).
 */
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { mapLimit } from "../utils/concurrency";
import { runChecks, extractImageUrls, buildLargeImageFindings } from "./checks";
import { scoreAudit } from "./scorer";
import { extractSignals, type PageSignals } from "./signals";
import {
  discoverUrls,
  fetchPage,
  checkLinkStatuses,
  headContentLengths,
} from "./crawler";
import type { AuditResult, Finding } from "./types";

const IMAGES_PER_PAGE = 8;

export interface RunOptions {
  /** Force single-page mode (used by the landing-page QuickAudit). */
  singlePage?: boolean;
  /** Run the bounded image-size pass (Standard+ deep analysis). */
  checkImages?: boolean;
  /** Explicit URL list (platform-API discovery, Premium) — skips sitemap/spider. */
  urls?: string[];
  onProgress?: (done: number, total: number) => void;
}

export interface FullRun extends AuditResult {
  mode: "SITEMAP" | "SPIDER" | "SINGLE_PAGE" | "PLATFORM";
  /** Per-page fingerprints for change detection (Phase 3). */
  signals: PageSignals[];
}

export async function runAudit(
  baseUrl: string,
  opts: RunOptions = {}
): Promise<FullRun> {
  let urls: string[];
  let mode: FullRun["mode"];

  if (opts.urls && opts.urls.length > 0) {
    urls = opts.urls.slice(0, env.AUDIT_MAX_PAGES);
    mode = "PLATFORM";
  } else if (opts.singlePage) {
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
    return { ...empty, mode, signals: [] };
  }

  const allFindings: Finding[] = [];
  const signals: PageSignals[] = [];
  const imageCandidates: { pageUrl: string; imgUrl: string }[] = [];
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
            {
              url,
              html: page.html,
              status: page.status,
              responseMs: page.responseMs,
              headers: page.headers,
              redirectCount: page.redirectCount,
            },
            linkStatuses
          )
        );
        signals.push(extractSignals(url, page.html));
        if (opts.checkImages) {
          for (const imgUrl of extractImageUrls(page.html, url, IMAGES_PER_PAGE)) {
            imageCandidates.push({ pageUrl: url, imgUrl });
          }
        }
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

  // Bounded image-size pass: dedupe candidates, HEAD a global sample, flag heavy.
  if (imageCandidates.length > 0) {
    const uniqueImgs = [...new Set(imageCandidates.map((c) => c.imgUrl))];
    const sizes = await headContentLengths(uniqueImgs, env.AUDIT_IMAGE_SAMPLE);
    allFindings.push(
      ...buildLargeImageFindings(imageCandidates, sizes, env.AUDIT_MAX_IMAGE_BYTES)
    );
  }

  const result = scoreAudit(allFindings, urls.length);
  logger.info("audit_done", {
    baseUrl,
    mode,
    pages: urls.length,
    score: result.score,
    issues: result.findings.length,
  });
  return { ...result, mode, signals };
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
