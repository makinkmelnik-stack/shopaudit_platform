import { z } from "zod";

export const createKeySchema = z.object({
  name: z.string().trim().min(1, "Вкажіть назву ключа").max(60),
});

export const keyIdParam = z.object({ id: z.string().cuid() });

export type CreateKeyInput = z.infer<typeof createKeySchema>;
