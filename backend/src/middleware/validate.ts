/**
 * Zod validation middleware. Validates body/query/params and replaces them
 * with the parsed (typed, coerced) values.
 */
import type { Request, Response, NextFunction } from "express";
import { ZodError, type ZodTypeAny } from "zod";
import { AppError } from "../utils/AppError";

type Source = "body" | "query" | "params";

export function validate(schema: ZodTypeAny, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[source]);
      // Query/params are read-only getters in Express 5; assign defensively.
      (req as unknown as Record<string, unknown>)[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        throw AppError.badRequest("Помилка валідації", err.flatten().fieldErrors);
      }
      throw err;
    }
  };
}
