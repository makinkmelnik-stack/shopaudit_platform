import { z } from "zod";

export const storePlatformEnum = z.enum(["NONE", "SHOPIFY", "WOOCOMMERCE"]);

// Platform credentials are write-only: accepted here, never returned by the API.
const platformFields = {
  platform: storePlatformEnum.optional(),
  platformKey: z.string().trim().max(200).optional().or(z.literal("")),
  platformSecret: z.string().trim().max(200).optional().or(z.literal("")),
};

export const createStoreSchema = z.object({
  name: z.string().trim().min(1, "Вкажіть назву").max(120),
  url: z.string().url("Невірний URL"),
  sitemapUrl: z.string().url("Невірний URL sitemap").optional().or(z.literal("")),
  ...platformFields,
});

export const updateStoreSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  url: z.string().url().optional(),
  sitemapUrl: z.string().url().optional().or(z.literal("")),
  isActive: z.boolean().optional(),
  ...platformFields,
});

export const storeIdParam = z.object({ id: z.string().cuid() });

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
