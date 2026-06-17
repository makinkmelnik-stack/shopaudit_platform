import { describe, it, expect } from "vitest";
import {
  generateShareToken,
  looksLikeShareToken,
  isValidHexColor,
  resolvePublicBranding,
  DEFAULT_BRANDING,
} from "../src/modules/branding/branding";

describe("share tokens", () => {
  it("generates URL-safe tokens that pass the shape check", () => {
    const t = generateShareToken();
    expect(looksLikeShareToken(t)).toBe(true);
    expect(t).not.toBe(generateShareToken());
  });

  it("rejects malformed tokens", () => {
    expect(looksLikeShareToken("short")).toBe(false);
    expect(looksLikeShareToken("has spaces in it 1234567890")).toBe(false);
    expect(looksLikeShareToken("")).toBe(false);
  });
});

describe("isValidHexColor", () => {
  it("accepts #RRGGBB only", () => {
    expect(isValidHexColor("#2563eb")).toBe(true);
    expect(isValidHexColor("#FFF")).toBe(false);
    expect(isValidHexColor("2563eb")).toBe(false);
    expect(isValidHexColor("#12345g")).toBe(false);
  });
});

describe("resolvePublicBranding", () => {
  const profile = { brandName: "Agency X", logoUrl: "https://x/logo.png", color: "#ff0000" };

  it("uses the agency profile when white-label is allowed", () => {
    expect(resolvePublicBranding(profile, true)).toEqual({
      brandName: "Agency X",
      logoUrl: "https://x/logo.png",
      color: "#ff0000",
    });
  });

  it("falls back to the default when the plan lost white-label", () => {
    expect(resolvePublicBranding(profile, false)).toEqual(DEFAULT_BRANDING);
  });

  it("falls back to default when no profile exists", () => {
    expect(resolvePublicBranding(null, true)).toEqual(DEFAULT_BRANDING);
  });

  it("sanitises an invalid stored color", () => {
    const b = resolvePublicBranding({ ...profile, color: "red" }, true);
    expect(b.color).toBe(DEFAULT_BRANDING.color);
  });
});
