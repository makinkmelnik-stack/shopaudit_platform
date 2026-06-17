import axios from "axios";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { logger } from "../../lib/logger";
import { roleToPlan } from "../../config/plans";

/** Agency brand name for the report header (Premium white-label), or default. */
async function resolveBrandName(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, branding: { select: { brandName: true } } },
  });
  if (user?.branding && roleToPlan(user.role).features.whiteLabel) {
    return user.branding.brandName;
  }
  return "ShopAudit";
}

/**
 * Telegram delivery.
 *
 * Note on Telegram's API limits: a bot CANNOT initiate a chat by @username or
 * phone number — the user must message the bot first, which gives us a numeric
 * chat_id. So:
 *   • numeric contact (chat_id)  → send immediately
 *   • @username / +phone         → log as PENDING + return a deep link telling
 *                                  the user to open the bot and press Start
 * This mirrors how the production Python bot links accounts.
 */

function buildReportMessage(
  audit: {
    id: string;
    score: number | null;
    grade: string | null;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
    store: { name: string; url: string };
  },
  brandName = "ShopAudit"
): string {
  return [
    `🛡 <b>${brandName} · Звіт аудиту: ${audit.store.name}</b>`,
    `🌐 ${audit.store.url}`,
    "",
    `Оцінка: <b>${audit.score ?? "—"}/100</b> (${audit.grade ?? "—"})`,
    `🔴 Критичних: ${audit.criticalCount}`,
    `🟡 Попереджень: ${audit.warningCount}`,
    `🔵 Інформаційних: ${audit.infoCount}`,
    "",
    `ID аудиту: <code>${audit.id}</code>`,
  ].join("\n");
}

async function sendTelegramMessage(chatId: string, text: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN) {
    throw AppError.badRequest("TELEGRAM_BOT_TOKEN не налаштовано на сервері");
  }
  const apiUrl = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
  await axios.post(apiUrl, {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  });
}

export const telegramService = {
  async sendReport(userId: string, auditId: string, contact: string) {
    const audit = await prisma.audit.findFirst({
      where: { id: auditId, userId },
      include: { store: { select: { name: true, url: true } } },
    });
    if (!audit) throw AppError.notFound("Аудит не знайдено");
    if (audit.status !== "COMPLETED") {
      throw AppError.badRequest("Звіт ще не готовий — аудит не завершено");
    }

    const isNumericChatId = /^\d{6,}$/.test(contact);
    const delivery = await prisma.telegramDelivery.create({
      data: { auditId, contact, status: "PENDING" },
    });

    if (!isNumericChatId) {
      // Can't push by username/phone — instruct user to open the bot.
      logger.info("tg_delivery_pending_link", { auditId, contact });
      return {
        delivery,
        status: "PENDING" as const,
        instruction:
          "Щоб отримати звіт, відкрийте бота та натисніть Start. Після цього звіт буде надіслано автоматично.",
      };
    }

    try {
      const brandName = await resolveBrandName(userId);
      await sendTelegramMessage(contact, buildReportMessage(audit, brandName));
      const updated = await prisma.telegramDelivery.update({
        where: { id: delivery.id },
        data: { status: "SENT", sentAt: new Date() },
      });
      return { delivery: updated, status: "SENT" as const };
    } catch (err) {
      const msg = (err as Error).message;
      await prisma.telegramDelivery.update({
        where: { id: delivery.id },
        data: { status: "FAILED", error: msg.slice(0, 300) },
      });
      throw AppError.badRequest(`Не вдалося надіслати у Telegram: ${msg}`);
    }
  },
};
