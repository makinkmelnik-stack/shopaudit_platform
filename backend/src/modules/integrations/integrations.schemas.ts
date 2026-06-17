import { z } from "zod";

export const callbackQuery = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
});

export const storeIdParam = z.object({ storeId: z.string().cuid() });

export const linkStoreSchema = z.object({
  gscSiteUrl: z.string().max(300).optional().nullable(),
  ga4PropertyId: z
    .string()
    .regex(/^properties\/\d+$/, "Формат: properties/123456")
    .optional()
    .nullable()
    .or(z.literal("")),
});

export type LinkStoreInput = z.infer<typeof linkStoreSchema>;
