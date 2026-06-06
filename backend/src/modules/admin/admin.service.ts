import type { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { paginate, toSkipTake, type PaginationQuery } from "../../utils/pagination";

export const adminService = {
  async listUsers(q: PaginationQuery) {
    const where: Prisma.UserWhereInput = {};
    if (q.search) {
      where.OR = [
        { email: { contains: q.search, mode: "insensitive" } },
        { name: { contains: q.search, mode: "insensitive" } },
      ];
    }
    const { skip, take } = toSkipTake(q.page, q.pageSize);
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: q.sortDir },
        skip,
        take,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { stores: true, audits: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);
    return paginate(rows, total, q.page, q.pageSize);
  },

  async setRole(userId: string, role: Role) {
    return prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, role: true },
    });
  },
};
