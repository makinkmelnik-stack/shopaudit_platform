/**
 * Singleton PrismaClient.
 * In dev, reuse across hot-reloads to avoid exhausting DB connections.
 */
import { PrismaClient } from "@prisma/client";
import { isProd } from "../config/env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isProd ? ["error"] : ["query", "warn", "error"],
  });

if (!isProd) globalForPrisma.prisma = prisma;
