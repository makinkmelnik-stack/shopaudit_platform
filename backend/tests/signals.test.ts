import { describe, it, expect } from "vitest";
import { extractSignals, diffSnapshots, type PageSignals } from "../src/audit-engine/signals";

const productHtml = (price: string, title = "Кросівки", desc = "Зручні кросівки") => `
  <html><head><title>${title}</title>
  <meta name="description" content="${desc}">
  <script type="application/ld+json">
    {"@type":"Product","name":"${title}","offers":{"@type":"Offer","price":"${price}"}}
  </script></head>
  <body><h1>${title}</h1><p>Опис товару тут.</p></body></html>`;

describe("extractSignals", () => {
  it("extracts title, meta, h1 and price", () => {
    const s = extractSignals("https://shop/p1", productHtml("1299"));
    expect(s.title).toBe("Кросівки");
    expect(s.metaDesc).toBe("Зручні кросівки");
    expect(s.h1).toBe("Кросівки");
    expect(s.price).toBe("1299");
    expect(s.contentHash).toHaveLength(40); // sha1 hex
  });

  it("ignores script/style noise in the content hash", () => {
    const a = extractSignals("https://x", "<html><body><p>Hello world</p><script>var x=1</script></body></html>");
    const b = extractSignals("https://x", "<html><body><p>Hello world</p><script>var x=999</script></body></html>");
    expect(a.contentHash).toBe(b.contentHash);
  });
});

describe("diffSnapshots", () => {
  const base: PageSignals = {
    url: "https://shop/p1",
    title: "Кросівки",
    metaDesc: "desc",
    h1: "Кросівки",
    price: "1299",
    contentHash: "aaa",
  };

  it("detects a price change", () => {
    const next = { ...base, price: "999", contentHash: "bbb" };
    const changes = diffSnapshots([base], [next]);
    expect(changes).toContainEqual({ url: "https://shop/p1", kind: "PRICE", oldValue: "1299", newValue: "999" });
  });

  it("detects added and removed pages", () => {
    const added: PageSignals = { ...base, url: "https://shop/p2" };
    const changes = diffSnapshots([base], [added]);
    const kinds = changes.map((c) => `${c.kind}:${c.url}`);
    expect(kinds).toContain("ADDED:https://shop/p2");
    expect(kinds).toContain("REMOVED:https://shop/p1");
  });

  it("falls back to CONTENT only when no tracked field changed", () => {
    const next = { ...base, contentHash: "ccc" }; // same title/price/meta, body text changed
    const changes = diffSnapshots([base], [next]);
    expect(changes).toEqual([{ url: "https://shop/p1", kind: "CONTENT", oldValue: null, newValue: null }]);
  });

  it("does not emit CONTENT when a specific change already covers the page", () => {
    const next = { ...base, title: "Нова назва", contentHash: "ccc" };
    const changes = diffSnapshots([base], [next]);
    expect(changes.map((c) => c.kind)).toEqual(["TITLE"]);
  });

  it("reports no changes for identical snapshots", () => {
    expect(diffSnapshots([base], [{ ...base }])).toEqual([]);
  });
});
