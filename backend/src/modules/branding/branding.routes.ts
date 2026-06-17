import { Router } from "express";
import type { Request, Response } from "express";
import { brandingService } from "./branding.service";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  upsertBrandingSchema,
  auditIdParam,
  tokenParam,
} from "./branding.schemas";

// ── Authenticated white-label management ─────────────────────────────────────
const brandingRoutes = Router();

brandingRoutes.use(authenticate);

brandingRoutes.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    res.json({ branding: await brandingService.get(req.user!.sub) });
  })
);

brandingRoutes.put(
  "/",
  validate(upsertBrandingSchema),
  asyncHandler(async (req: Request, res: Response) => {
    res.json({ branding: await brandingService.upsert(req.user!.sub, req.body) });
  })
);

brandingRoutes.post(
  "/share/:auditId",
  validate(auditIdParam, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    res.json(await brandingService.share(req.user!.sub, req.params.auditId));
  })
);

brandingRoutes.delete(
  "/share/:auditId",
  validate(auditIdParam, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    await brandingService.unshare(req.user!.sub, req.params.auditId);
    res.status(204).send();
  })
);

// ── Public branded report (no auth) ──────────────────────────────────────────
const publicReportRoutes = Router();

publicReportRoutes.get(
  "/reports/:token",
  validate(tokenParam, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    res.json(await brandingService.publicReport(req.params.token));
  })
);

export { brandingRoutes, publicReportRoutes };
