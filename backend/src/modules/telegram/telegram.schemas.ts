import { z } from "zod";

// Accept either a Telegram @username or a phone number (+380...).
const contactRegex = /^(@[a-zA-Z0-9_]{4,32}|\+?\d{10,15})$/;

export const sendReportSchema = z.object({
  auditId: z.string().cuid(),
  contact: z
    .string()
    .trim()
    .regex(contactRegex, "Вкажіть @username або номер телефону (+380XXXXXXXXX)"),
});

export type SendReportInput = z.infer<typeof sendReportSchema>;
