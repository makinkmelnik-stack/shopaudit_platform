/**
 * Per-page SEO / technical checks. Pure functions over parsed HTML.
 */
import * as cheerio from "cheerio";
import type { Finding, Severity } from "./types";

interface PageContext {
  url: string;
  html: string;
  status: number;
  responseMs: number;
}

function make(
  pageUrl: string,
  type: string,
  severity: Severity,
  message: string
): Finding {
  return { pageUrl, type, severity, message };
}

/**
 * Run all single-page checks and return findings.
 * `linkStatuses` maps absolute URLs found on the page to their HTTP status
 * (resolved by the crawler) so we can flag broken links.
 */
export function runChecks(
  ctx: PageContext,
  linkStatuses: Map<string, number> = new Map()
): Finding[] {
  const { url, html, responseMs } = ctx;
  const $ = cheerio.load(html);
  const findings: Finding[] = [];

  // ── HTTPS ──────────────────────────────────────────────────
  if (url.startsWith("http://")) {
    findings.push(make(url, "no_https", "WARNING", "Сторінка віддається по HTTP, не HTTPS"));
  }

  // ── <title> ────────────────────────────────────────────────
  const title = $("head > title").first().text().trim();
  if (!title) {
    findings.push(make(url, "missing_title", "CRITICAL", "Відсутній тег <title>"));
  } else if (title.length < 10 || title.length > 70) {
    findings.push(
      make(
        url,
        "title_length",
        "WARNING",
        `Довжина <title> = ${title.length} (рекомендовано 10–70 символів)`
      )
    );
  }

  // ── meta description ───────────────────────────────────────
  const metaDesc = $('meta[name="description"]').attr("content")?.trim();
  if (!metaDesc) {
    findings.push(
      make(url, "missing_meta_description", "CRITICAL", "Відсутній meta description")
    );
  }

  // ── H1 ─────────────────────────────────────────────────────
  const h1Count = $("h1").length;
  if (h1Count === 0) {
    findings.push(make(url, "missing_h1", "WARNING", "На сторінці немає H1 заголовка"));
  } else if (h1Count > 1) {
    findings.push(
      make(url, "multiple_h1", "INFO", `На сторінці ${h1Count} H1 заголовків (бажано 1)`)
    );
  }

  // ── Images without alt ─────────────────────────────────────
  const imgs = $("img").toArray();
  const noAlt = imgs.filter((img) => {
    const alt = $(img).attr("alt");
    return alt === undefined || alt.trim() === "";
  });
  if (noAlt.length > 0) {
    findings.push(
      make(
        url,
        "image_no_alt",
        "WARNING",
        `${noAlt.length} з ${imgs.length} зображень без атрибута alt`
      )
    );
  }

  // ── Canonical ──────────────────────────────────────────────
  if ($('link[rel="canonical"]').length === 0) {
    findings.push(make(url, "missing_canonical", "INFO", "Відсутній <link rel=\"canonical\">"));
  }

  // ── Open Graph ─────────────────────────────────────────────
  if ($('meta[property^="og:"]').length === 0) {
    findings.push(make(url, "missing_og", "INFO", "Відсутня Open Graph розмітка (og:*)"));
  }

  // ── Schema.org ─────────────────────────────────────────────
  const hasJsonLd = $('script[type="application/ld+json"]').length > 0;
  const hasMicrodata = $("[itemtype*='schema.org']").length > 0;
  if (!hasJsonLd && !hasMicrodata) {
    findings.push(make(url, "no_schema_org", "INFO", "Відсутня Schema.org розмітка"));
  }

  // ── Broken links (from resolved statuses) ──────────────────
  let broken = 0;
  for (const status of linkStatuses.values()) {
    if (status >= 400) broken++;
  }
  if (broken > 0) {
    findings.push(
      make(url, "broken_link", "CRITICAL", `${broken} битих посилань (4xx/5xx)`)
    );
  }

  // ── Slow response ──────────────────────────────────────────
  if (responseMs > 3000) {
    findings.push(
      make(url, "slow_response", "WARNING", `Повільна відповідь: ${responseMs} мс`)
    );
  }

  return findings;
}
