import type { TeamRole } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { assertPlanFeature } from "../../lib/planGuard";
import { normalizeEmail } from "./team";

const MAX_MEMBERS = 10;

const MEMBER_FIELDS = {
  id: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
  member: { select: { name: true, email: true } },
} as const;

export const teamService = {
  /** Team workspaces are a Premium (owner-side) feature. */
  async assertOwnerAllowed(userId: string) {
    await assertPlanFeature(userId, "teamRoles", "Командний доступ доступний з тарифу Premium");
  },

  // ── Owner side ──────────────────────────────────────────────────────────────

  async listMembers(ownerId: string) {
    return prisma.teamMember.findMany({
      where: { ownerId },
      orderBy: { createdAt: "asc" },
      select: MEMBER_FIELDS,
    });
  },

  async invite(ownerId: string, rawEmail: string, role: TeamRole) {
    await this.assertOwnerAllowed(ownerId);
    const email = normalizeEmail(rawEmail);

    const owner = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { email: true },
    });
    if (owner && normalizeEmail(owner.email) === email) {
      throw AppError.badRequest("Не можна запросити самого себе");
    }

    const count = await prisma.teamMember.count({ where: { ownerId } });
    if (count >= MAX_MEMBERS) {
      throw AppError.badRequest(`Максимум ${MAX_MEMBERS} учасників команди`);
    }

    const existing = await prisma.teamMember.findUnique({
      where: { ownerId_email: { ownerId, email } },
    });
    if (existing) throw AppError.conflict("Цю адресу вже запрошено");

    // If the invitee is already registered, link them immediately (still
    // PENDING — they accept from their side).
    const invitee = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    const member = await prisma.teamMember.create({
      data: { ownerId, email, role, memberId: invitee?.id ?? null },
      select: MEMBER_FIELDS,
    });
    logger.info("team_invited", { ownerId, email, role });
    return member;
  },

  async updateRole(ownerId: string, id: string, role: TeamRole) {
    await this.assertMemberOfOwner(ownerId, id);
    return prisma.teamMember.update({
      where: { id },
      data: { role },
      select: MEMBER_FIELDS,
    });
  },

  async remove(ownerId: string, id: string) {
    await this.assertMemberOfOwner(ownerId, id);
    await prisma.teamMember.delete({ where: { id } });
    logger.info("team_member_removed", { ownerId, memberRowId: id });
  },

  async assertMemberOfOwner(ownerId: string, id: string) {
    const row = await prisma.teamMember.findFirst({
      where: { id, ownerId },
      select: { id: true },
    });
    if (!row) throw AppError.notFound("Учасника не знайдено");
  },

  // ── Member side ─────────────────────────────────────────────────────────────

  /** Workspaces I belong to + invites waiting for my email. */
  async myMemberships(userId: string) {
    const me = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!me) throw AppError.notFound("Користувача не знайдено");

    return prisma.teamMember.findMany({
      where: {
        OR: [{ memberId: userId }, { email: normalizeEmail(me.email), memberId: null }],
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        role: true,
        status: true,
        createdAt: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async accept(userId: string, id: string) {
    const me = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!me) throw AppError.notFound("Користувача не знайдено");

    const invite = await prisma.teamMember.findFirst({
      where: {
        id,
        OR: [{ memberId: userId }, { email: normalizeEmail(me.email) }],
      },
    });
    if (!invite) throw AppError.notFound("Запрошення не знайдено");

    return prisma.teamMember.update({
      where: { id },
      data: { memberId: userId, status: "ACTIVE" },
      select: {
        id: true,
        role: true,
        status: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    });
  },

  /** Decline an invite / leave a team (member side). */
  async leave(userId: string, id: string) {
    const me = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!me) throw AppError.notFound("Користувача не знайдено");

    const row = await prisma.teamMember.findFirst({
      where: {
        id,
        OR: [{ memberId: userId }, { email: normalizeEmail(me.email) }],
      },
      select: { id: true },
    });
    if (!row) throw AppError.notFound("Запрошення не знайдено");
    await prisma.teamMember.delete({ where: { id } });
  },
};
