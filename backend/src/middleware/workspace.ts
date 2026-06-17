/**
 * Workspace context (Phase 4, Premium team roles). Runs AFTER `authenticate`.
 *
 * When the request carries `X-Workspace: <ownerId>` and the caller is an
 * ACTIVE member of that owner's team, `req.user.sub` is swapped to the
 * owner id — every downstream service then operates on the owner's data
 * without modification. VIEWER members are limited to read-only methods.
 * Without the header the request runs in the caller's own workspace.
 */
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/AppError";
import { roleToPlan } from "../config/plans";
import { canMutate, isReadOnlyMethod, WORKSPACE_HEADER } from "../modules/team/team";

export async function workspaceContext(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const ownerId = req.headers[WORKSPACE_HEADER];
  if (!ownerId || typeof ownerId !== "string" || !req.user) return next();
  if (ownerId === req.user.sub) return next(); // own workspace — no-op

  const membership = await prisma.teamMember.findFirst({
    where: { ownerId, memberId: req.user.sub, status: "ACTIVE" },
    include: { owner: { select: { role: true, isActive: true } } },
  });
  if (!membership || !membership.owner.isActive) {
    throw AppError.forbidden("Немає доступу до цього робочого простору");
  }
  // Downgrade safety: the owner's plan must still include team roles.
  if (!roleToPlan(membership.owner.role).features.teamRoles) {
    throw AppError.forbidden("Тариф власника більше не включає командний доступ");
  }
  if (!canMutate(membership.role) && !isReadOnlyMethod(req.method)) {
    throw AppError.forbidden("Роль «Перегляд» не дозволяє вносити зміни");
  }

  // Act on the owner's data; keep who actually acted for logging.
  req.workspace = { ownerId, actorId: req.user.sub, role: membership.role };
  req.user = { ...req.user, sub: ownerId };
  next();
}
