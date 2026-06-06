import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { paginate, toSkipTake, type PaginationQuery } from "../../utils/pagination";
import type { CreateStoreInput, UpdateStoreInput } from "./stores.schemas";

const SORTABLE = new Set(["createdAt", "name", "productsCount", "updatedAt"]);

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

    return paginate(rows, total, q.page, q.pageSize);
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
    return store;
  },

  async create(userId: string, input: CreateStoreInput) {
    return prisma.store.create({
      data: {
        userId,
        name: input.name,
        url: input.url,
        sitemapUrl: input.sitemapUrl || null,
      },
    });
  },

  async update(userId: string, id: string, input: UpdateStoreInput) {
    await this.assertOwner(userId, id);
    return prisma.store.update({
      where: { id },
      data: {
        ...input,
        sitemapUrl:
          input.sitemapUrl === "" ? null : input.sitemapUrl ?? undefined,
      },
    });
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
