import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { encrypt, decrypt, encryptionReady } from "../../lib/crypto";
import { assertPlanFeature } from "../../lib/planGuard";
import {
  buildMonitorPayload,
  buildAuditPayload,
  buildTestPayload,
  sendWebhook,
  type MonitorAlert,
  type AuditAlert,
} from "./notifications";
import type { CreateChannelInput, UpdateChannelInput } from "./notifications.schemas";

// Never expose the encrypted webhook secret to clients.
const PUBLIC_FIELDS = {
  id: true,
  type: true,
  label: true,
  enabled: true,
  alertOnDown: true,
  notifyOnAudit: true,
  createdAt: true,
} as const;

export const notificationsService = {
  /** Notifications need a monitoring-tier plan AND server-side encryption. */
  async assertAllowed(userId: string) {
    const plan = await assertPlanFeature(
      userId,
      "monitoring",
      "Сповіщення доступні з тарифу Basic"
    );
    if (!encryptionReady()) {
      throw AppError.badRequest("Сервер не налаштовано для шифрування (INTEGRATIONS_ENC_KEY)");
    }
    return plan;
  },

  async list(userId: string) {
    return prisma.notificationChannel.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: PUBLIC_FIELDS,
    });
  },

  async create(userId: string, input: CreateChannelInput) {
    await this.assertAllowed(userId);
    return prisma.notificationChannel.create({
      data: {
        userId,
        type: input.type,
        webhookUrl: encrypt(input.webhookUrl),
        label: input.label || null,
        alertOnDown: input.alertOnDown ?? true,
        notifyOnAudit: input.notifyOnAudit ?? false,
      },
      select: PUBLIC_FIELDS,
    });
  },

  async update(userId: string, id: string, input: UpdateChannelInput) {
    await this.assertOwner(userId, id);
    return prisma.notificationChannel.update({
      where: { id },
      data: {
        label: input.label,
        enabled: input.enabled,
        alertOnDown: input.alertOnDown,
        notifyOnAudit: input.notifyOnAudit,
        ...(input.webhookUrl ? { webhookUrl: encrypt(input.webhookUrl) } : {}),
      },
      select: PUBLIC_FIELDS,
    });
  },

  async remove(userId: string, id: string) {
    await this.assertOwner(userId, id);
    await prisma.notificationChannel.delete({ where: { id } });
  },

  /** Send a test message to verify the webhook works. */
  async test(userId: string, id: string) {
    await this.assertAllowed(userId);
    const channel = await this.getOwned(userId, id);
    const ok = await sendWebhook(decrypt(channel.webhookUrl), buildTestPayload(channel.type));
    if (!ok) throw AppError.badRequest("Не вдалося надіслати тестове повідомлення");
    return { ok };
  },

  async assertOwner(userId: string, id: string) {
    const found = await prisma.notificationChannel.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!found) throw AppError.notFound("Канал не знайдено");
  },

  async getOwned(userId: string, id: string) {
    const channel = await prisma.notificationChannel.findFirst({ where: { id, userId } });
    if (!channel) throw AppError.notFound("Канал не знайдено");
    return channel;
  },

  // ── Internal triggers (fire-and-forget from monitoring / audits) ────────────

  /** Push a monitor state-change alert to all enabled alert channels. */
  async notifyMonitorAlert(userId: string, alert: MonitorAlert) {
    const channels = await prisma.notificationChannel.findMany({
      where: { userId, enabled: true, alertOnDown: true },
    });
    await Promise.all(
      channels.map((c) =>
        sendWebhook(decrypt(c.webhookUrl), buildMonitorPayload(c.type, alert)).catch(() => false)
      )
    );
  },

  /** Push an audit completion summary to all enabled report channels. */
  async notifyAuditComplete(userId: string, alert: AuditAlert) {
    const channels = await prisma.notificationChannel.findMany({
      where: { userId, enabled: true, notifyOnAudit: true },
    });
    if (channels.length === 0) return;
    await Promise.all(
      channels.map((c) =>
        sendWebhook(decrypt(c.webhookUrl), buildAuditPayload(c.type, alert)).catch(() => false)
      )
    );
  },
};
