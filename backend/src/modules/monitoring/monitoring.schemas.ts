import { z } from "zod";

export const monitorTypeEnum = z.enum(["UPTIME", "SSL", "DOMAIN", "SITEMAP"]);

export const configureMonitorsSchema = z.object({
  monitors: z
    .array(
      z.object({
        type: monitorTypeEnum,
        enabled: z.boolean(),
        // 5 min … 1 week
        intervalMin: z.coerce.number().int().min(5).max(10_080).optional(),
      })
    )
    .min(1, "Вкажіть хоча б один монітор")
    .max(4),
});

export const storeIdParam = z.object({ storeId: z.string().cuid() });
export const monitorIdParam = z.object({ id: z.string().cuid() });

export type ConfigureMonitorsInput = z.infer<typeof configureMonitorsSchema>;
