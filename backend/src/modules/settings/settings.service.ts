import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { hashPassword, verifyPassword } from "../../utils/password";
import type { UpdateProfileInput, ChangePasswordInput } from "./settings.schemas";

export const settingsService = {
  async updateProfile(userId: string, input: UpdateProfileInput) {
    const telegramUsername =
      input.telegramUsername === "" || input.telegramUsername === undefined
        ? input.telegramUsername === ""
          ? null
          : undefined
        : input.telegramUsername.replace(/^@/, "");

    const user = await prisma.user.update({
      where: { id: userId },
      data: { name: input.name, telegramUsername },
      select: { id: true, email: true, name: true, role: true, telegramUsername: true },
    });
    return user;
  },

  async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw AppError.notFound("Користувача не знайдено");

    const ok = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!ok) throw AppError.badRequest("Поточний пароль невірний");

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(input.newPassword) },
    });
    return { ok: true };
  },
};
