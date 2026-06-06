import { prisma } from "../../lib/prisma";
import { hashPassword, verifyPassword } from "../../utils/password";
import { signToken } from "../../utils/jwt";
import { AppError } from "../../utils/AppError";
import type { RegisterInput, LoginInput } from "./auth.schemas";

function publicUser(u: {
  id: string;
  email: string;
  name: string | null;
  role: string;
  telegramUsername: string | null;
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    telegramUsername: u.telegramUsername,
  };
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existing) throw AppError.conflict("Користувач з таким email вже існує");

    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        name: input.name,
      },
    });

    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    return { token, user: publicUser(user) };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user || !user.isActive) {
      throw AppError.unauthorized("Невірний email або пароль");
    }
    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) throw AppError.unauthorized("Невірний email або пароль");

    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    return { token, user: publicUser(user) };
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw AppError.notFound("Користувача не знайдено");
    return publicUser(user);
  },
};
