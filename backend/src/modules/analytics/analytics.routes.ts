import { Router } from "express";
import { analyticsController } from "./analytics.controller";
import { authenticate } from "../../middleware/auth";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

router.use(authenticate);
router.get("/overview", asyncHandler(analyticsController.overview));
router.get("/score-trend", asyncHandler(analyticsController.scoreTrend));
router.get("/issues-by-type", asyncHandler(analyticsController.issuesByType));

export default router;
