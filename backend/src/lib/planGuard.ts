/**
 * Shared plan-feature gate. Replaces the fetch-user → roleToPlan → throw
 * boilerplate that was duplicated across feature services.
 */
import { prisma } from "./prisma";
import { AppError } from "../utils/AppError";
import { roleToPlan, type Plan, type PlanFeatures } from "../config/plans";

/**
 * Ensure the user's plan includes `feature`; returns the resolved plan.
 * `requirement` is the human-readable first sentence of the upsell message,
 * e.g. "Моніторинг доступний з тарифу Basic".
 */
export async function assertPlanFeature(
  userId: string,
  feature: keyof PlanFeatures,
  requirement: string
): Promise<Plan> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user) throw AppError.notFound("Користувача не знайдено");

  const plan = roleToPlan(user.role);
  if (!plan.features[feature]) {
    throw AppError.forbidden(`${requirement}. Поточний тариф — ${plan.name}.`);
  }
  return plan;
}
