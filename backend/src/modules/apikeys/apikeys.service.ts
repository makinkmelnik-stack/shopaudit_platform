import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { assertPlanFeature } from "../../lib/planGuard";
import { generateApiKey } from "./apikeys";

const MAX_KEYS_PER_USER = 10;

// The hash never leaves the server.
const PUBLIC_FIELDS = {
  id: true,
  name: true,
  prefix: true,
  lastUsedAt: true,
  revokedAt: true,
  createdAt: true,
} as const;

export const apiKeysService = {
  /** API keys are a Premium feature. */
  async assertAllowed(userId: string) {
    await assertPlanFeature(userId, "apiAccess", "REST API доступний з тарифу Premium");
  },

  async list(userId: string) {
    return prisma.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: PUBLIC_FIELDS,
    });
  },

  /** Create a key; the full secret is returned ONCE and never stored. */
  async create(userId: string, name: string) {
    await this.assertAllowed(userId);

    const active = await prisma.apiKey.count({
      where: { userId, revokedAt: null },
    });
    if (active >= MAX_KEYS_PER_USER) {
      throw AppError.badRequest(`Максимум ${MAX_KEYS_PER_USER} активних ключів`);
    }

    const generated = generateApiKey();
    const apiKey = await prisma.apiKey.create({
      data: {
        userId,
        name,
        prefix: generated.prefix,
        keyHash: generated.keyHash,
      },
      select: PUBLIC_FIELDS,
    });
    logger.info("api_key_created", { userId, apiKeyId: apiKey.id });
    return { apiKey, key: generated.key };
  },

  /** Soft-revoke: the key stops working but stays in the list for audit. */
  async revoke(userId: string, id: string) {
    const found = await prisma.apiKey.findFirst({
      where: { id, userId },
      select: { id: true, revokedAt: true },
    });
    if (!found) throw AppError.notFound("Ключ не знайдено");
    if (found.revokedAt) return; // already revoked — idempotent
    await prisma.apiKey.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
    logger.info("api_key_revoked", { userId, apiKeyId: id });
  },
};
