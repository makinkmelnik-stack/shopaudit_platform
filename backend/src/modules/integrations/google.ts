/**
 * Google OAuth 2.0 + GA4/GSC data clients (Phase 3, Standard+).
 * Pure helpers (state signing, auth-URL building, response parsers) are
 * exported separately and unit-tested; the `async` functions do network I/O.
 */
import crypto from "node:crypto";
import axios from "axios";
import { env } from "../../config/env";
import { encryptionReady } from "../../lib/crypto";

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/webmasters.readonly", // Search Console
  "https://www.googleapis.com/auth/analytics.readonly", // GA4
  "openid",
  "email",
];

/** OAuth is usable only when client creds AND a token-encryption key exist. */
export function googleConfigured(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) && encryptionReady();
}

// ── Signed CSRF state (carries the userId through the redirect) ───────────────
const STATE_TTL_MS = 10 * 60 * 1000;

function stateSecret(): string {
  return env.INTEGRATIONS_ENC_KEY || env.JWT_SECRET;
}

export function signState(userId: string, now = Date.now()): string {
  const payload = `${userId}.${now}.${crypto.randomBytes(8).toString("hex")}`;
  const sig = crypto.createHmac("sha256", stateSecret()).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

export function verifyState(state: string, now = Date.now()): { userId: string } | null {
  const [body, sig] = state.split(".");
  if (!body || !sig) return null;
  const payload = Buffer.from(body, "base64url").toString("utf8");
  const expected = crypto.createHmac("sha256", stateSecret()).update(payload).digest("base64url");
  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return null;
  }
  const [userId, ts] = payload.split(".");
  if (!userId || !ts || now - Number(ts) > STATE_TTL_MS) return null;
  return { userId };
}

export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent", // force a refresh_token every time
    state,
  });
  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

// ── Tokens ───────────────────────────────────────────────────────────────────
export interface TokenSet {
  accessToken: string | null;
  refreshToken: string | null;
  scope: string | null;
  expiresAt: Date | null;
}

export function parseTokenResponse(data: unknown, now = Date.now()): TokenSet {
  const d = data as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    expires_in?: number;
  };
  return {
    accessToken: d.access_token ?? null,
    refreshToken: d.refresh_token ?? null,
    scope: d.scope ?? null,
    expiresAt: typeof d.expires_in === "number" ? new Date(now + d.expires_in * 1000) : null,
  };
}

async function tokenRequest(body: Record<string, string>): Promise<TokenSet> {
  const resp = await axios.post(TOKEN_ENDPOINT, new URLSearchParams(body).toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    validateStatus: () => true,
  });
  if (resp.status !== 200) {
    const msg = (resp.data as { error_description?: string })?.error_description ?? resp.status;
    throw new Error(`Google token endpoint: ${msg}`);
  }
  return parseTokenResponse(resp.data);
}

export function exchangeCode(code: string): Promise<TokenSet> {
  return tokenRequest({
    code,
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    grant_type: "authorization_code",
  });
}

export function refreshAccessToken(refreshToken: string): Promise<TokenSet> {
  return tokenRequest({
    refresh_token: refreshToken,
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    grant_type: "refresh_token",
  });
}

export async function revokeToken(token: string): Promise<void> {
  await axios
    .post(REVOKE_ENDPOINT, new URLSearchParams({ token }).toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    })
    .catch(() => undefined);
}

export async function fetchUserEmail(accessToken: string): Promise<string | null> {
  try {
    const resp = await axios.get("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
      validateStatus: () => true,
    });
    return (resp.data as { email?: string })?.email ?? null;
  } catch {
    return null;
  }
}

// ── Search Console ────────────────────────────────────────────────────────────
export interface GscSite {
  siteUrl: string;
  permissionLevel: string;
}

export function parseGscSites(data: unknown): GscSite[] {
  const entries = (data as { siteEntry?: { siteUrl?: string; permissionLevel?: string }[] })
    ?.siteEntry ?? [];
  return entries
    .filter((e) => e.siteUrl)
    .map((e) => ({ siteUrl: e.siteUrl as string, permissionLevel: e.permissionLevel ?? "" }));
}

export interface GscSummary {
  clicks: number;
  impressions: number;
  ctr: number; // percent
  position: number;
}

export function parseGscSummary(data: unknown): GscSummary {
  const r =
    (data as { rows?: { clicks?: number; impressions?: number; ctr?: number; position?: number }[] })
      ?.rows?.[0] ?? {};
  return {
    clicks: Math.round(r.clicks ?? 0),
    impressions: Math.round(r.impressions ?? 0),
    ctr: r.ctr != null ? Math.round(r.ctr * 1000) / 10 : 0,
    position: r.position != null ? Math.round(r.position * 10) / 10 : 0,
  };
}

export async function listGscSites(accessToken: string): Promise<GscSite[]> {
  const resp = await axios.get("https://www.googleapis.com/webmasters/v3/sites", {
    headers: { Authorization: `Bearer ${accessToken}` },
    validateStatus: () => true,
  });
  if (resp.status !== 200) throw new Error(`GSC sites: статус ${resp.status}`);
  return parseGscSites(resp.data);
}

export async function fetchGscSummary(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string
): Promise<GscSummary> {
  const resp = await axios.post(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    { startDate, endDate, dimensions: [], rowLimit: 1 },
    { headers: { Authorization: `Bearer ${accessToken}` }, validateStatus: () => true }
  );
  if (resp.status !== 200) throw new Error(`GSC query: статус ${resp.status}`);
  return parseGscSummary(resp.data);
}

// ── GA4 ───────────────────────────────────────────────────────────────────────
export interface Ga4Property {
  property: string; // "properties/123456"
  displayName: string;
}

export function parseGa4Properties(data: unknown): Ga4Property[] {
  const summaries = (data as {
    accountSummaries?: { propertySummaries?: { property?: string; displayName?: string }[] }[];
  })?.accountSummaries ?? [];
  const out: Ga4Property[] = [];
  for (const acc of summaries) {
    for (const p of acc.propertySummaries ?? []) {
      if (p.property) out.push({ property: p.property, displayName: p.displayName ?? p.property });
    }
  }
  return out;
}

export interface Ga4Summary {
  sessions: number;
  totalUsers: number;
  conversions: number;
}

export function parseGa4Report(data: unknown): Ga4Summary {
  const vals = (data as { rows?: { metricValues?: { value?: string }[] }[] })?.rows?.[0]
    ?.metricValues ?? [];
  const n = (i: number) => Math.round(Number(vals[i]?.value ?? 0));
  return { sessions: n(0), totalUsers: n(1), conversions: n(2) };
}

export async function listGa4Properties(accessToken: string): Promise<Ga4Property[]> {
  const resp = await axios.get(
    "https://analyticsadmin.googleapis.com/v1beta/accountSummaries",
    { headers: { Authorization: `Bearer ${accessToken}` }, validateStatus: () => true }
  );
  if (resp.status !== 200) throw new Error(`GA4 properties: статус ${resp.status}`);
  return parseGa4Properties(resp.data);
}

export async function fetchGa4Summary(
  accessToken: string,
  property: string
): Promise<Ga4Summary> {
  const resp = await axios.post(
    `https://analyticsdata.googleapis.com/v1beta/${property}:runReport`,
    {
      dateRanges: [{ startDate: "28daysAgo", endDate: "today" }],
      metrics: [{ name: "sessions" }, { name: "totalUsers" }, { name: "conversions" }],
    },
    { headers: { Authorization: `Bearer ${accessToken}` }, validateStatus: () => true }
  );
  if (resp.status !== 200) throw new Error(`GA4 report: статус ${resp.status}`);
  return parseGa4Report(resp.data);
}
