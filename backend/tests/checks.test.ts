import { describe, it, expect } from "vitest";
import {
  runChecks,
  extractImageUrls,
  buildLargeImageFindings,
} from "../src/audit-engine/checks";

const ctx = (html: string, url = "https://example.com", responseMs = 100) => ({
  url,
  html,
  status: 200,
  responseMs,
});

function types(html: string, url?: string, ms?: number): string[] {
  return runChecks(ctx(html, url, ms)).map((f) => f.type);
}

describe("runChecks", () => {
  it("flags a missing title", () => {
    expect(types("<html><head></head><body></body></html>")).toContain("missing_title");
  });

  it("flags a too-short title", () => {
    expect(types("<html><head><title>Hi</title></head></html>")).toContain("title_length");
  });

  it("accepts a good title (no title_length finding)", () => {
    const html = `<html><head><title>A perfectly reasonable page title</title>
      <meta name="description" content="desc"><link rel="canonical" href="/">
      <meta property="og:title" content="x">
      <script type="application/ld+json">{}</script></head><body><h1>H</h1></body></html>`;
    expect(types(html)).not.toContain("title_length");
  });

  it("flags missing meta description", () => {
    expect(types("<html><head><title>Some title here</title></head></html>")).toContain(
      "missing_meta_description"
    );
  });

  it("flags missing H1 and multiple H1", () => {
    expect(types("<html><body></body></html>")).toContain("missing_h1");
    expect(types("<html><body><h1>a</h1><h1>b</h1></body></html>")).toContain("multiple_h1");
  });

  it("flags images without alt", () => {
    const html = "<html><body><img src='a.jpg'><img src='b.jpg' alt='ok'></body></html>";
    expect(types(html)).toContain("image_no_alt");
  });

  it("does not flag images when all have alt", () => {
    const html = "<html><body><img src='a.jpg' alt='x'></body></html>";
    expect(types(html)).not.toContain("image_no_alt");
  });

  it("flags HTTP (non-HTTPS) pages", () => {
    expect(types("<html></html>", "http://insecure.com")).toContain("no_https");
  });

  it("flags slow responses", () => {
    expect(types("<html></html>", "https://x.com", 5000)).toContain("slow_response");
  });

  it("flags missing schema.org / canonical / og", () => {
    const t = types("<html><head><title>Title goes here</title><meta name='description' content='d'></head><body><h1>x</h1></body></html>");
    expect(t).toContain("no_schema_org");
    expect(t).toContain("missing_canonical");
    expect(t).toContain("missing_og");
  });

  // ── Phase 1 additions ──────────────────────────────────────
  it("flags a noindex page", () => {
    const html = "<html><head><meta name='robots' content='noindex, follow'></head><body></body></html>";
    expect(types(html)).toContain("noindex_page");
  });

  it("flags a missing viewport meta", () => {
    expect(types("<html><head></head><body></body></html>")).toContain("missing_viewport");
  });

  it("does not flag viewport when present", () => {
    const html = "<html><head><meta name='viewport' content='width=device-width'></head><body></body></html>";
    expect(types(html)).not.toContain("missing_viewport");
  });

  it("flags thin content", () => {
    expect(types("<html><body><p>short</p></body></html>")).toContain("thin_content");
  });

  it("flags redirect chains of 2+", () => {
    const found = runChecks({ url: "https://x.com", html: "<html></html>", status: 200, responseMs: 10, redirectCount: 3 });
    expect(found.map((f) => f.type)).toContain("redirect_chain");
  });

  it("flags missing compression on large pages", () => {
    const big = "<html><body>" + "x".repeat(20_000) + "</body></html>";
    const found = runChecks({ url: "https://x.com", html: big, status: 200, responseMs: 10, headers: { "content-encoding": "identity" } });
    expect(found.map((f) => f.type)).toContain("no_compression");
  });

  it("does not flag compression when gzip is present", () => {
    const big = "<html><body>" + "x".repeat(20_000) + "</body></html>";
    const found = runChecks({ url: "https://x.com", html: big, status: 200, responseMs: 10, headers: { "content-encoding": "gzip" } });
    expect(found.map((f) => f.type)).not.toContain("no_compression");
  });

  it("flags an incomplete Product schema (missing price/sku)", () => {
    const html = `<html><head><script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Product","name":"Tee"}
    </script></head><body></body></html>`;
    expect(types(html)).toContain("incomplete_product_schema");
  });

  it("accepts a complete Product schema", () => {
    const html = `<html><head><script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Product","name":"Tee","sku":"A1",
       "aggregateRating":{"ratingValue":4.5},
       "offers":{"@type":"Offer","price":"19.99","availability":"InStock"}}
    </script></head><body></body></html>`;
    expect(types(html)).not.toContain("incomplete_product_schema");
  });

  it("flags hreflang without x-default", () => {
    const html = `<html><head>
      <link rel="alternate" hreflang="uk" href="/uk">
      <link rel="alternate" hreflang="en" href="/en"></head><body></body></html>`;
    expect(types(html)).toContain("hreflang_issue");
  });
});

describe("extractImageUrls", () => {
  it("resolves absolute URLs and skips data:/svg", () => {
    const html =
      '<img src="/a.jpg"><img src="data:image/png;base64,xx"><img src="logo.svg"><img src="https://cdn.x/y.png">';
    const urls = extractImageUrls(html, "https://shop.com/p");
    expect(urls).toContain("https://shop.com/a.jpg");
    expect(urls).toContain("https://cdn.x/y.png");
    expect(urls.some((u) => u.startsWith("data:"))).toBe(false);
    expect(urls.some((u) => u.endsWith(".svg"))).toBe(false);
  });

  it("caps the number of returned images", () => {
    const html = Array.from({ length: 20 }, (_, i) => `<img src="/i${i}.jpg">`).join("");
    expect(extractImageUrls(html, "https://x.com", 5)).toHaveLength(5);
  });
});

describe("buildLargeImageFindings", () => {
  it("flags pages whose images exceed the size limit", () => {
    const candidates = [
      { pageUrl: "https://x/p1", imgUrl: "https://x/big.jpg" },
      { pageUrl: "https://x/p1", imgUrl: "https://x/small.jpg" },
      { pageUrl: "https://x/p2", imgUrl: "https://x/ok.jpg" },
    ];
    const sizes = new Map([
      ["https://x/big.jpg", 3_000_000],
      ["https://x/small.jpg", 100_000],
      ["https://x/ok.jpg", 50_000],
    ]);
    const findings = buildLargeImageFindings(candidates, sizes, 2_000_000);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      pageUrl: "https://x/p1",
      type: "large_image",
      severity: "WARNING",
    });
  });

  it("ignores images whose size is unknown", () => {
    const candidates = [{ pageUrl: "p", imgUrl: "u" }];
    expect(buildLargeImageFindings(candidates, new Map(), 1000)).toEqual([]);
  });
});
