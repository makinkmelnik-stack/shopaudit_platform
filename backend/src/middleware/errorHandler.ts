/**
 * Central error handler + 404 handler.
 * Converts AppError and known Prisma errors into clean JSON responses.
 */
import type { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/AppError";
import { logger } from "../lib/logger";
import { isProd } from "../config/env";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(AppError.notFound(`Маршрут не знайдено: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Known operational error
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  // Prisma: unique constraint, not found, etc.
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        error: { code: "CONFLICT", message: "Запис із такими даними вже існує" },
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "Запис не знайдено" },
      });
      return;
    }
  }

  const message = err instanceof Error ? err.message : "Unknown error";
  logger.error("unhandled_error", { message, stack: (err as Error)?.stack });

  res.status(500).json({
    error: {
      code: "INTERNAL",
      message: isProd ? "Внутрішня помилка сервера" : message,
    },
  });
}
