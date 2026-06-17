/**
 * White-label primitives (Phase 4, Premium). Pure — unit tested.
 */
import crypto from "node:crypto";

/** URL-safe token for public report links (~32 chars). */
export function generateShareToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function looksLikeShareToken(raw: string): boolean {
  return /^[A-Za-z0-9_-]{24,64}$/.test(raw);
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export interface PublicBranding {
  brandName: string;
  logoUrl: string | null;
  color: string;
}

export const DEFAULT_BRANDING: PublicBranding = {
  brandName: "ShopAudit",
  logoUrl: null,
  color: "#2563eb",
};

/** Branding shown on a public report: the agency's profile or the default. */
export function resolvePublicBranding(
  branding: { brandName: string; logoUrl: string | null; color: string | null } | null,
  whiteLabelAllowed: boolean
): PublicBranding {
  if (!branding || !whiteLabelAllowed) return DEFAULT_BRANDING;
  return {
    brandName: branding.brandName,
    logoUrl: branding.logoUrl,
    color: branding.color && isValidHexColor(branding.color) ? branding.color : DEFAULT_BRANDING.color,
  };
}
