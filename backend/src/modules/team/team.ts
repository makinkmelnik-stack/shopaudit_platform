/**
 * Team primitives (Phase 4, Premium). Pure — unit tested.
 */
import type { TeamRole } from "@prisma/client";

export const WORKSPACE_HEADER = "x-workspace";

/** Invite emails are matched case-insensitively. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Can this workspace role perform mutating requests? */
export function canMutate(role: TeamRole): boolean {
  return role === "EDITOR";
}

/** HTTP methods that a VIEWER is allowed to use. */
export function isReadOnlyMethod(method: string): boolean {
  const m = method.toUpperCase();
  return m === "GET" || m === "HEAD" || m === "OPTIONS";
}

/** Does a pending invite target this user's email? */
export function inviteMatchesEmail(inviteEmail: string, userEmail: string): boolean {
  return normalizeEmail(inviteEmail) === normalizeEmail(userEmail);
}
