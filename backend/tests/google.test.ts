import { describe, it, expect, beforeAll } from "vitest";

let g: typeof import("../src/modules/integrations/google");

beforeAll(async () => {
  process.env.DATABASE_URL ||= "postgresql://u:p@localhost:5433/db?schema=public";
  process.env.JWT_SECRET ||= "test_secret_at_least_16_chars_long";
  process.env.GOOGLE_CLIENT_ID ||= "test-client.apps.googleusercontent.com";
  process.env.GOOGLE_REDIRECT_URI ||=
    "http://localhost:4000/api/integrations/google/callback";
  g = await import("../src/modules/integrations/google");
});

describe("OAuth state", () => {
  it("round-trips a signed state", () => {
    const state = g.signState("user_123");
    expect(g.verifyState(state)?.userId).toBe("user_123");
  });

  it("rejects a tampered signature", () => {
    const state = g.signState("user_123");
    const [body] = state.split(".");
    expect(g.verifyState(`${body}.deadbeef`)).toBeNull();
    expect(g.verifyState("garbage")).toBeNull();
  });

  it("rejects an expired state", () => {
    const state = g.signState("user_123", 0); // signed at epoch
    expect(g.verifyState(state, Date.now())).toBeNull();
  });
});

describe("buildAuthUrl", () => {
  it("includes scopes, offline access and the state", () => {
    const url = g.buildAuthUrl("STATE123");
    expect(url.startsWith("https://accounts.google.com/o/oauth2/v2/auth?")).toBe(true);
    expect(url).toContain("access_type=offline");
    expect(url).toContain("prompt=consent");
    expect(url).toContain("state=STATE123");
    expect(url).toContain("webmasters.readonly");
    expect(url).toContain("analytics.readonly");
  });
});

describe("parseTokenResponse", () => {
  it("normalises a Google token payload", () => {
    const t = g.parseTokenResponse(
      { access_token: "at", refresh_token: "rt", scope: "s", expires_in: 3600 },
      1_000
    );
    expect(t.accessToken).toBe("at");
    expect(t.refreshToken).toBe("rt");
    expect(t.expiresAt?.getTime()).toBe(1_000 + 3600 * 1000);
  });
});

describe("GSC parsers", () => {
  it("parses the sites list", () => {
    const sites = g.parseGscSites({
      siteEntry: [
        { siteUrl: "https://a.com/", permissionLevel: "siteOwner" },
        { permissionLevel: "siteUnverifiedUser" },
      ],
    });
    expect(sites).toEqual([{ siteUrl: "https://a.com/", permissionLevel: "siteOwner" }]);
  });

  it("aggregates a search-analytics summary", () => {
    const s = g.parseGscSummary({
      rows: [{ clicks: 120, impressions: 4000, ctr: 0.03, position: 7.84 }],
    });
    expect(s).toEqual({ clicks: 120, impressions: 4000, ctr: 3, position: 7.8 });
  });

  it("returns zeros for an empty result", () => {
    expect(g.parseGscSummary({})).toEqual({ clicks: 0, impressions: 0, ctr: 0, position: 0 });
  });
});

describe("GA4 parsers", () => {
  it("flattens account → property summaries", () => {
    const props = g.parseGa4Properties({
      accountSummaries: [
        { propertySummaries: [{ property: "properties/111", displayName: "Shop" }] },
        { propertySummaries: [{ property: "properties/222" }] },
      ],
    });
    expect(props).toEqual([
      { property: "properties/111", displayName: "Shop" },
      { property: "properties/222", displayName: "properties/222" },
    ]);
  });

  it("reads metric values from a runReport row", () => {
    const r = g.parseGa4Report({
      rows: [{ metricValues: [{ value: "1500" }, { value: "900" }, { value: "42" }] }],
    });
    expect(r).toEqual({ sessions: 1500, totalUsers: 900, conversions: 42 });
  });
});
