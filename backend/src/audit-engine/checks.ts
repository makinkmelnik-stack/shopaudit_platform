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
  /** Lower-cased response headers (optional — enables compression check). */
  headers?: Record<string, string>;
  /** Number of HTTP redirects followed before the final response. */
  redirectCount?: number;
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
  const { url, html, responseMs, headers, redirectCount } = ctx;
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
  } else {
    // Deep validation of a Product entity (e-commerce niche).
    const productGaps = validateProductSchema($);
    if (productGaps.length > 0) {
      findings.push(
        make(
          url,
          "incomplete_product_schema",
          "WARNING",
          `Schema.org Product без полів: ${productGaps.join(", ")}`
        )
      );
    }
  }

  // ── Indexability (meta robots) ─────────────────────────────
  const robots = (
    $('meta[name="robots"]').attr("content") ??
    $('meta[name="googlebot"]').attr("content") ??
    headers?.["x-robots-tag"] ??
    ""
  ).toLowerCase();
  if (robots.includes("noindex")) {
    findings.push(
      make(url, "noindex_page", "CRITICAL", "Сторінку закрито від індексації (noindex)")
    );
  }

  // ── Viewport / mobile-meta ─────────────────────────────────
  if ($('meta[name="viewport"]').length === 0) {
    findings.push(
      make(url, "missing_viewport", "WARNING", "Відсутній <meta name=\"viewport\"> — проблеми на мобільних")
    );
  }

  // ── Hreflang (multilingual stores) ─────────────────────────
  const alternates = $('link[rel="alternate"][hreflang]').toArray();
  if (alternates.length > 0) {
    const hasXDefault = alternates.some(
      (el) => $(el).attr("hreflang")?.toLowerCase() === "x-default"
    );
    if (!hasXDefault) {
      findings.push(
        make(url, "hreflang_issue", "INFO", "У hreflang-розмітці немає x-default")
      );
    }
  }

  // ── Thin content ───────────────────────────────────────────
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();
  if (html.length > 0 && bodyText.length < 200) {
    findings.push(
      make(url, "thin_content", "WARNING", `Замало тексту на сторінці (${bodyText.length} символів)`)
    );
  }

  // ── Redirect chains ────────────────────────────────────────
  if ((redirectCount ?? 0) >= 2) {
    findings.push(
      make(url, "redirect_chain", "WARNING", `Ланцюжок із ${redirectCount} редиректів до сторінки`)
    );
  }

  // ── Compression (gzip/br) ──────────────────────────────────
  if (headers) {
    const encoding = headers["content-encoding"] ?? "";
    const compressed = /gzip|br|deflate|zstd/.test(encoding);
    if (!compressed && html.length > 15_000) {
      findings.push(
        make(url, "no_compression", "INFO", "Сторінка віддається без стиснення (gzip/br)")
      );
    }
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

/** Collect up to `cap` candidate image URLs from a page (absolute; skip data/svg). */
export function extractImageUrls(html: string, pageUrl: string, cap = 8): string[] {
  const $ = cheerio.load(html);
  const urls: string[] = [];
  for (const img of $("img[src]").toArray()) {
    const src = $(img).attr("src");
    if (!src || src.startsWith("data:")) continue;
    try {
      const abs = new URL(src, pageUrl);
      if (/\.svg($|\?)/i.test(abs.pathname)) continue;
      urls.push(abs.toString());
    } catch {
      /* ignore malformed src */
    }
    if (urls.length >= cap) break;
  }
  return urls;
}

/**
 * Build `large_image` findings (one per page) from resolved image byte sizes.
 * Candidates with no known size (HEAD failed / not sampled) are ignored.
 */
export function buildLargeImageFindings(
  candidates: { pageUrl: string; imgUrl: string }[],
  sizes: Map<string, number>,
  maxBytes: number
): Finding[] {
  const oversizeByPage = new Map<string, number>();
  for (const { pageUrl, imgUrl } of candidates) {
    const size = sizes.get(imgUrl);
    if (size != null && size > maxBytes) {
      oversizeByPage.set(pageUrl, (oversizeByPage.get(pageUrl) ?? 0) + 1);
    }
  }
  const mb = (maxBytes / 1_000_000).toFixed(1);
  const findings: Finding[] = [];
  for (const [pageUrl, count] of oversizeByPage) {
    findings.push(
      make(pageUrl, "large_image", "WARNING", `${count} зображень важчі за ${mb} МБ`)
    );
  }
  return findings;
}

/** Required fields we expect on a well-formed schema.org Product offer. */
const PRODUCT_FIELDS: Record<string, string> = {
  price: "ціна",
  availability: "наявність",
  sku: "SKU",
  rating: "рейтинг",
};

/**
 * Inspect JSON-LD + microdata for a Product entity and return the
 * human-readable labels of any missing commerce-critical fields.
 * Returns [] when there is no Product on the page (nothing to validate).
 */
function validateProductSchema($: cheerio.CheerioAPI): string[] {
  // Flatten every JSON-LD node into a searchable blob keyed by lower-cased text.
  const blobs: string[] = [];
  let sawProduct = false;

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).text().trim();
    if (!raw) return;
    try {
      const json = JSON.parse(raw);
      const nodes = Array.isArray(json) ? json : json["@graph"] ?? [json];
      for (const node of nodes) {
        const type = String(node?.["@type"] ?? "").toLowerCase();
        if (type.includes("product")) {
          sawProduct = true;
          blobs.push(JSON.stringify(node).toLowerCase());
        }
      }
    } catch {
      /* malformed JSON-LD — ignore, other checks may still apply */
    }
  });

  // Microdata fallback.
  if (!sawProduct && $('[itemtype*="schema.org/Product" i]').length > 0) {
    sawProduct = true;
    blobs.push($('[itemtype*="schema.org/Product" i]').html()?.toLowerCase() ?? "");
  }

  if (!sawProduct) return [];

  const blob = blobs.join(" ");
  const missing: string[] = [];
  for (const [key, label] of Object.entries(PRODUCT_FIELDS)) {
    // `ratingvalue`/`aggregaterating` both satisfy the "rating" expectation.
    const present = key === "rating" ? /rating|review/.test(blob) : blob.includes(key);
    if (!present) missing.push(label);
  }
  return missing;
}
