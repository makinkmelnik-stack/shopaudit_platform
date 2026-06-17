import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { paginate, toSkipTake, type PaginationQuery } from "../../utils/pagination";
import { roleToPlan, isUnlimited } from "../../config/plans";
import { encrypt, encryptionReady } from "../../lib/crypto";
import { assertPlanFeature } from "../../lib/planGuard";
import { assertSafeTargetUrl } from "../../lib/urlGuard";
import type { CreateStoreInput, UpdateStoreInput } from "./stores.schemas";

const SORTABLE = new Set(["createdAt", "name", "productsCount", "updatedAt"]);

/** Platform credentials are write-only — never serialise them to clients. */
function sanitize<T extends { platformKey?: unknown; platformSecret?: unknown }>(
  store: T
): Omit<T, "platformKey" | "platformSecret"> {
  const { platformKey: _k, platformSecret: _s, ...rest } = store;
  return rest;
}

/**
 * Validate + encrypt the platform fields of a create/update payload.
 * `undefined` fields leave the row unchanged; an empty string clears the
 * stored credential.
 */
function platformData(input: CreateStoreInput | UpdateStoreInput): {
  platform?: "NONE" | "SHOPIFY" | "WOOCOMMERCE";
  platformKey?: string | null;
  platformSecret?: string | null;
} {
  const data: ReturnType<typeof platformData> = {};
  if (input.platform !== undefined) data.platform = input.platform;

  for (const field of ["platformKey", "platformSecret"] as const) {
    const value = input[field];
    if (value === undefined) continue;
    if (value === "") {
      data[field] = null;
    } else {
      if (!encryptionReady()) {
        throw AppError.badRequest(
          "Сервер не налаштовано для шифрування креденшіалів (INTEGRATIONS_ENC_KEY)"
        );
      }
      data[field] = encrypt(value);
    }
  }
  return data;
}

export const storesService = {
  async list(userId: string, q: PaginationQuery) {
    const where: Prisma.StoreWhereInput = { userId };
    if (q.search) {
      where.OR = [
        { name: { contains: q.search, mode: "insensitive" } },
        { url: { contains: q.search, mode: "insensitive" } },
      ];
    }

    const orderField = q.sortBy && SORTABLE.has(q.sortBy) ? q.sortBy : "createdAt";
    const { skip, take } = toSkipTake(q.page, q.pageSize);

    const [rows, total] = await Promise.all([
      prisma.store.findMany({
        where,
        orderBy: { [orderField]: q.sortDir },
        skip,
        take,
        include: {
          _count: { select: { audits: true } },
        },
      }),
      prisma.store.count({ where }),
    ]);

    return paginate(rows.map(sanitize), total, q.page, q.pageSize);
  },

  async getById(userId: string, id: string) {
    const store = await prisma.store.findFirst({
      where: { id, userId },
      include: {
        _count: { select: { audits: true } },
        audits: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, status: true, score: true, grade: true, createdAt: true },
        },
      },
    });
    if (!store) throw AppError.notFound("Магазин не знайдено");
    return sanitize(store);
  },

  async create(userId: string, input: CreateStoreInput) {
    assertSafeTargetUrl(input.url); // the crawler will fetch this URL
    await this.assertWithinStoreLimit(userId);
    if (input.platform && input.platform !== "NONE") {
      await this.assertPlatformAllowed(userId);
    }
    const store = await prisma.store.create({
      data: {
        userId,
        name: input.name,
        url: input.url,
        sitemapUrl: input.sitemapUrl || null,
        ...platformData(input),
      },
    });
    return sanitize(store);
  },

  /** Platform-API ingest (Shopify/WooCommerce) is a Premium feature. */
  async assertPlatformAllowed(userId: string) {
    await assertPlanFeature(
      userId,
      "apiAccess",
      "Shopify / WooCommerce доступні з тарифу Premium"
    );
  },

  /** Enforce the per-plan store quota before creating a new store. */
  async assertWithinStoreLimit(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) throw AppError.notFound("Користувача не знайдено");

    const plan = roleToPlan(user.role);
    if (isUnlimited(plan.limits.maxStores)) return;

    const count = await prisma.store.count({ where: { userId } });
    if (count >= plan.limits.maxStores) {
      throw AppError.forbidden(
        `Ліміт тарифу ${plan.name}: до ${plan.limits.maxStores} магазин(ів). ` +
          "Оновіть тариф, щоб додати більше."
      );
    }
  },

  async update(userId: string, id: string, input: UpdateStoreInput) {
    if (input.url) assertSafeTargetUrl(input.url);
    await this.assertOwner(userId, id);
    if (input.platform && input.platform !== "NONE") {
      await this.assertPlatformAllowed(userId);
    }
    const { platform: _p, platformKey: _k, platformSecret: _s, ...plain } = input;
    const store = await prisma.store.update({
      where: { id },
      data: {
        ...plain,
        sitemapUrl:
          input.sitemapUrl === "" ? null : input.sitemapUrl ?? undefined,
        ...platformData(input),
      },
    });
    return sanitize(store);
  },

  async remove(userId: string, id: string) {
    await this.assertOwner(userId, id);
    await prisma.store.delete({ where: { id } });
  },

  async assertOwner(userId: string, id: string) {
    const store = await prisma.store.findFirst({ where: { id, userId }, select: { id: true } });
    if (!store) throw AppError.notFound("Магазин не знайдено");
  },
};
