/**
 * Public REST API v1 (Phase 4, Premium) — authenticated with API keys.
 * Designed for CI/CD: `POST /v1/stores/:storeId/audits` is the
 * "audit-on-deploy" webhook from the product strategy.
 * Reuses the same services as the dashboard, so ownership and plan rules hold.
 */
import { Router } from "express";
import { z } from "zod";
import { apiKeyAuth } from "../../middleware/apiKeyAuth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { prisma } from "../../lib/prisma";
import { auditsService } from "../audits/audits.service";

const storeIdParam = z.object({ storeId: z.string().cuid() });
const auditIdParam = z.object({ id: z.string().cuid() });

const router = Router();

router.use(asyncHandler(apiKeyAuth));

/** List the caller's stores (id + url — enough to script against). */
router.get(
  "/stores",
  asyncHandler(async (req, res) => {
    const stores = await prisma.store.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: { id: true, name: true, url: true, isActive: true, createdAt: true },
    });
    res.json({ stores });
  })
);

/** Trigger an audit — the deploy webhook. Returns 202 + audit id to poll. */
router.post(
  "/stores/:storeId/audits",
  validate(storeIdParam, "params"),
  asyncHandler(async (req, res) => {
    const audit = await auditsService.start(req.user!.sub, req.params.storeId);
    res.status(202).json({ audit: { id: audit.id, status: audit.status } });
  })
);

/** Poll audit status / result. */
router.get(
  "/audits/:id",
  validate(auditIdParam, "params"),
  asyncHandler(async (req, res) => {
    const audit = await auditsService.getById(req.user!.sub, req.params.id);
    res.json({
      audit: {
        id: audit.id,
        storeId: audit.storeId,
        status: audit.status,
        score: audit.score,
        grade: audit.grade,
        pagesTotal: audit.pagesTotal,
        issuesCount: audit.issuesCount,
        criticalCount: audit.criticalCount,
        warningCount: audit.warningCount,
        infoCount: audit.infoCount,
        changesCount: audit.changesCount,
        createdAt: audit.createdAt,
        finishedAt: audit.finishedAt,
      },
    });
  })
);

export default router;
