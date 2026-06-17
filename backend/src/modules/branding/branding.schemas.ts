import { z } from "zod";

export const upsertBrandingSchema = z.object({
  brandName: z.string().trim().min(1, "Вкажіть назву бренду").max(60),
  logoUrl: z.string().url("Невірний URL лого").max(500).optional().or(z.literal("")),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Колір у форматі #RRGGBB")
    .optional()
    .or(z.literal("")),
});

export const auditIdParam = z.object({ auditId: z.string().cuid() });
export const tokenParam = z.object({ token: z.string().min(24).max(64) });

export type UpsertBrandingInput = z.infer<typeof upsertBrandingSchema>;
