/**
 * Authentication & role-based authorization middleware.
 */
import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { verifyToken } from "../utils/jwt";
import { AppError } from "../utils/AppError";

/** Require a valid JWT; attaches req.user. */
export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw AppError.unauthorized("Відсутній токен авторизації");
  }
  const token = header.slice(7).trim();
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    throw AppError.unauthorized("Недійсний або прострочений токен");
  }
}

/** Require the authenticated user to have one of the given roles. */
export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw AppError.unauthorized();
    if (roles.length && !roles.includes(req.user.role)) {
      throw AppError.forbidden("Недостатньо прав для цієї дії");
    }
    next();
  };
}
