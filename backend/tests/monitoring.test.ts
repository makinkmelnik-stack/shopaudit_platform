import { describe, it, expect } from "vitest";
import {
  classifyExpiry,
  classifyUptime,
  daysUntil,
  parseRdapExpiry,
  registrableDomain,
  validateSitemapXml,
} from "../src/monitoring/checks";

describe("classifyExpiry", () => {
  it("DOWN when already expired", () => {
    expect(classifyExpiry(-1, 30)).toBe("DOWN");
  });
  it("WARNING within the warning window", () => {
    expect(classifyExpiry(10, 30)).toBe("WARNING");
    expect(classifyExpiry(30, 30)).toBe("WARNING");
  });
  it("OK when comfortably ahead", () => {
    expect(classifyExpiry(120, 30)).toBe("OK");
  });
});

describe("classifyUptime", () => {
  it("2xx/3xx → OK", () => {
    expect(classifyUptime(200)).toBe("OK");
    expect(classifyUptime(301)).toBe("OK");
  });
  it("4xx/5xx → DOWN", () => {
    expect(classifyUptime(404)).toBe("DOWN");
    expect(classifyUptime(503)).toBe("DOWN");
  });
  it("0 (network error) → UNKNOWN", () => {
    expect(classifyUptime(0)).toBe("UNKNOWN");
  });
});

describe("daysUntil", () => {
  it("counts whole days ahead", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    expect(daysUntil(new Date("2026-01-11T00:00:00Z"), now)).toBe(10);
    expect(daysUntil(new Date("2025-12-31T00:00:00Z"), now)).toBe(-1);
  });
});

describe("parseRdapExpiry", () => {
  it("extracts the expiration event date", () => {
    const rdap = {
      events: [
        { eventAction: "registration", eventDate: "2010-01-01T00:00:00Z" },
        { eventAction: "expiration", eventDate: "2027-05-20T00:00:00Z" },
      ],
    };
    expect(parseRdapExpiry(rdap)?.toISOString()).toBe("2027-05-20T00:00:00.000Z");
  });
  it("returns null when there is no expiration event", () => {
    expect(parseRdapExpiry({ events: [] })).toBeNull();
    expect(parseRdapExpiry({})).toBeNull();
    expect(parseRdapExpiry(null)).toBeNull();
  });
});

describe("registrableDomain", () => {
  it("strips subdomains and www", () => {
    expect(registrableDomain("www.example.com")).toBe("example.com");
    expect(registrableDomain("shop.example.com")).toBe("example.com");
  });
  it("keeps two-level public suffixes", () => {
    expect(registrableDomain("www.rozetka.com.ua")).toBe("rozetka.com.ua");
    expect(registrableDomain("foo.bar.co.uk")).toBe("bar.co.uk");
  });
});

describe("validateSitemapXml", () => {
  it("counts urlset entries", () => {
    const xml = `<?xml version="1.0"?><urlset>
      <url><loc>https://x.com/a</loc></url>
      <url><loc>https://x.com/b</loc></url></urlset>`;
    expect(validateSitemapXml(xml)).toEqual({ urlCount: 2, isIndex: false });
  });
  it("detects a sitemap index", () => {
    const xml = `<?xml version="1.0"?><sitemapindex>
      <sitemap><loc>https://x.com/sitemap1.xml</loc></sitemap></sitemapindex>`;
    expect(validateSitemapXml(xml)).toEqual({ urlCount: 0, isIndex: true });
  });
});
