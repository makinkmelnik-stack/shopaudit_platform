import { z } from "zod";

// Normalised at the edge so case variants can't create duplicate accounts
// and team-invite matching (which compares lowercased emails) always works.
const emailField = z
  .string()
  .trim()
  .email("Невірний email")
  .transform((v) => v.toLowerCase());

export const registerSchema = z.object({
  email: emailField,
  password: z.string().min(8, "Пароль мінімум 8 символів"),
  name: z.preprocess(
    (v) => (!v || (typeof v === "string" && !v.trim()) ? undefined : v),
    z.string().trim().min(1).max(120).optional()
  ),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Введіть пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
