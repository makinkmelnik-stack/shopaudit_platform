import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { encrypt, decrypt } from "../../lib/crypto";
import { assertPlanFeature } from "../../lib/planGuard";
import {
  buildAuthUrl,
  signState,
  verifyState,
  exchangeCode,
  refreshAccessToken,
  fetchUserEmail,
  revokeToken,
  googleConfigured,
  listGscSites,
  listGa4Properties,
  fetchGscSummary,
  fetchGa4Summary,
} from "./google";

/** YYYY-MM-DD for `n` days before `from` (UTC). */
function daysAgo(n: number, from = new Date()): string {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export const integrationsService = {
  /** Block unless the user's plan includes analytics integrations (Standard+). */
  async assertAllowed(userId: string) {
    return assertPlanFeature(
      userId,
      "analyticsIntegrations",
      "Інтеграції GA4 / GSC доступні з тарифу Standard"
    );
  },

  /** Build the Google consent URL (with a signed state carrying the userId). */
  async getAuthUrl(userId: string) {
    await this.assertAllowed(userId);
    if (!googleConfigured()) {
      throw AppError.badRequest("Google OAuth не налаштовано на сервері");
    }
    return buildAuthUrl(signState(userId));
  },

  /** OAuth redirect handler. Returns the userId so the route can redirect. */
  async handleCallback(code: string, state: string) {
    const parsed = verifyState(state);
    if (!parsed) throw AppError.badRequest("Невірний або прострочений state");

    const tokens = await exchangeCode(code);
    if (!tokens.accessToken) throw AppError.badRequest("Не отримано access token");

    // refresh_token only comes back on first consent — keep the existing one
    // if Google didn't return a new one.
    const existing = await prisma.googleConnection.findUnique({
      where: { userId: parsed.userId },
      select: { refreshToken: true },
    });
    const refreshPlain = tokens.refreshToken ?? (existing ? decrypt(existing.refreshToken) : null);
    if (!refreshPlain) {
      throw AppError.badRequest("Google не повернув refresh token — спробуйте ще раз");
    }

    const email = await fetchUserEmail(tokens.accessToken);
    await prisma.googleConnection.upsert({
      where: { userId: parsed.userId },
      create: {
        userId: parsed.userId,
        googleEmail: email,
        accessToken: tokens.accessToken,
        refreshToken: encrypt(refreshPlain),
        scope: tokens.scope,
        expiresAt: tokens.expiresAt,
      },
      update: {
        googleEmail: email,
        accessToken: tokens.accessToken,
        refreshToken: encrypt(refreshPlain),
        scope: tokens.scope,
        expiresAt: tokens.expiresAt,
      },
    });
    logger.info("google_connected", { userId: parsed.userId });
    return parsed.userId;
  },

  async status(userId: string) {
    const conn = await prisma.googleConnection.findUnique({
      where: { userId },
      select: { googleEmail: true, scope: true, createdAt: true },
    });
    return {
      configured: googleConfigured(),
      connected: Boolean(conn),
      email: conn?.googleEmail ?? null,
      scope: conn?.scope ?? null,
    };
  },

  async disconnect(userId: string) {
    const conn = await prisma.googleConnection.findUnique({ where: { userId } });
    if (!conn) return;
    try {
      await revokeToken(decrypt(conn.refreshToken));
    } catch {
      /* best-effort revoke */
    }
    await prisma.googleConnection.delete({ where: { userId } });
    logger.info("google_disconnected", { userId });
  },

  /** Return a valid access token, refreshing via the stored refresh token. */
  async getAccessToken(userId: string): Promise<string> {
    const conn = await prisma.googleConnection.findUnique({ where: { userId } });
    if (!conn) throw AppError.badRequest("Google-акаунт не підключено");

    const fresh =
      conn.accessToken &&
      conn.expiresAt &&
      conn.expiresAt.getTime() - Date.now() > 60_000;
    if (fresh && conn.accessToken) return conn.accessToken;

    const tokens = await refreshAccessToken(decrypt(conn.refreshToken));
    if (!tokens.accessToken) throw AppError.badRequest("Не вдалося оновити токен Google");
    await prisma.googleConnection.update({
      where: { userId },
      data: { accessToken: tokens.accessToken, expiresAt: tokens.expiresAt },
    });
    return tokens.accessToken;
  },

  /** GSC sites + GA4 properties the connected account can read. */
  async listSources(userId: string) {
    await this.assertAllowed(userId);
    const token = await this.getAccessToken(userId);
    const [sites, properties] = await Promise.all([
      listGscSites(token).catch(() => []),
      listGa4Properties(token).catch(() => []),
    ]);
    return { sites, properties };
  },

  /** Pin a store to a GSC site URL and/or a GA4 property id. */
  async linkStore(
    userId: string,
    storeId: string,
    gscSiteUrl: string | null,
    ga4PropertyId: string | null
  ) {
    await this.assertAllowed(userId);
    const store = await prisma.store.findFirst({
      where: { id: storeId, userId },
      select: { id: true },
    });
    if (!store) throw AppError.notFound("Магазин не знайдено");
    return prisma.store.update({
      where: { id: storeId },
      data: { gscSiteUrl: gscSiteUrl || null, ga4PropertyId: ga4PropertyId || null },
    });
  },

  /** GSC + GA4 overlay (last 28 days) for a linked store. */
  async overview(userId: string, storeId: string) {
    await this.assertAllowed(userId);
    const store = await prisma.store.findFirst({
      where: { id: storeId, userId },
      select: { gscSiteUrl: true, ga4PropertyId: true },
    });
    if (!store) throw AppError.notFound("Магазин не знайдено");

    const token = await this.getAccessToken(userId);
    const [gsc, ga4] = await Promise.all([
      store.gscSiteUrl
        ? fetchGscSummary(token, store.gscSiteUrl, daysAgo(28), daysAgo(1)).catch(() => null)
        : Promise.resolve(null),
      store.ga4PropertyId
        ? fetchGa4Summary(token, store.ga4PropertyId).catch(() => null)
        : Promise.resolve(null),
    ]);
    return { gsc, ga4, linked: { gscSiteUrl: store.gscSiteUrl, ga4PropertyId: store.ga4PropertyId } };
  },
};
