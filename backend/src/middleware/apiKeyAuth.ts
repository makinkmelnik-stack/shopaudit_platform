/**
 * Authentication for the public v1 REST API (Phase 4, Premium).
 * Accepts "Authorization: Bearer sa_live_…" or "X-Api-Key: sa_live_…",
 * verifies the hash against active keys and attaches a JwtPayload-shaped
 * req.user so downstream services work unchanged. Mount via asyncHandler.
 */
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/AppError";
import { roleToPlan } from "../config/plans";
import {
  extractApiKey,
  hashApiKey,
  looksLikeApiKey,
} from "../modules/apikeys/apikeys";

export async function apiKeyAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const raw = extractApiKey(req.headers.authorization, req.headers["x-api-key"]);
  if (!raw || !looksLikeApiKey(raw)) {
    throw AppError.unauthorized("Потрібен API-ключ (Authorization: Bearer sa_live_…)");
  }

  const apiKey = await prisma.apiKey.findUnique({
    where: { keyHash: hashApiKey(raw) },
    include: { user: { select: { id: true, email: true, role: true, isActive: true } } },
  });
  if (!apiKey || apiKey.revokedAt) {
    throw AppError.unauthorized("Недійсний або відкликаний API-ключ");
  }
  if (!apiKey.user.isActive) {
    throw AppError.forbidden("Акаунт деактивовано");
  }

  const plan = roleToPlan(apiKey.user.role);
  if (!plan.features.apiAccess) {
    throw AppError.forbidden(
      `REST API доступний з тарифу Premium. Поточний тариф — ${plan.name}.`
    );
  }

  req.user = { sub: apiKey.user.id, email: apiKey.user.email, role: apiKey.user.role };

  // Usage tracking — best-effort, off the request path.
  void prisma.apiKey
    .update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
    .catch(() => undefined);

  next();
}
