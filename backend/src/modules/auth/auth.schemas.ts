import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Невірний email"),
  password: z.string().min(8, "Пароль мінімум 8 символів"),
  name: z.string().trim().min(1).max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Невірний email"),
  password: z.string().min(1, "Введіть пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
