/**
 * Augment Express Request with the authenticated user payload and the
 * optional team-workspace context (Phase 4).
 */
import type { TeamRole } from "@prisma/client";
import type { JwtPayload } from "../utils/jwt";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
      /** Set when acting inside another user's workspace via X-Workspace. */
      workspace?: { ownerId: string; actorId: string; role: TeamRole };
    }
  }
}

export {};
