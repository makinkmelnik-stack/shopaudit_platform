import { z } from "zod";

// Restrict webhook hosts to Slack/Discord — also mitigates SSRF, since the
// server POSTs to this URL.
const ALLOWED_HOST = /^(hooks\.slack\.com|(canary\.|ptb\.)?discord(app)?\.com)$/i;

const webhookUrl = z
  .string()
  .url()
  .max(500)
  .refine((u) => {
    try {
      return ALLOWED_HOST.test(new URL(u).hostname);
    } catch {
      return false;
    }
  }, "Дозволені лише вебхуки Slack або Discord");

export const createChannelSchema = z.object({
  type: z.enum(["SLACK", "DISCORD"]),
  webhookUrl,
  label: z.string().trim().max(60).optional(),
  alertOnDown: z.boolean().optional(),
  notifyOnAudit: z.boolean().optional(),
});

export const updateChannelSchema = z.object({
  webhookUrl: webhookUrl.optional(),
  label: z.string().trim().max(60).optional(),
  enabled: z.boolean().optional(),
  alertOnDown: z.boolean().optional(),
  notifyOnAudit: z.boolean().optional(),
});

export const channelIdParam = z.object({ id: z.string().cuid() });

export type CreateChannelInput = z.infer<typeof createChannelSchema>;
export type UpdateChannelInput = z.infer<typeof updateChannelSchema>;
