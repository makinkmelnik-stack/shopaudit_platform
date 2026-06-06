import { z } from "zod";

export const createStoreSchema = z.object({
  name: z.string().trim().min(1, "Вкажіть назву").max(120),
  url: z.string().url("Невірний URL"),
  sitemapUrl: z.string().url("Невірний URL sitemap").optional().or(z.literal("")),
});

export const updateStoreSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  url: z.string().url().optional(),
  sitemapUrl: z.string().url().optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const storeIdParam = z.object({ id: z.string().cuid() });

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
