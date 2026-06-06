import { describe, it, expect } from "vitest";
import { runChecks } from "../src/audit-engine/checks";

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
});
