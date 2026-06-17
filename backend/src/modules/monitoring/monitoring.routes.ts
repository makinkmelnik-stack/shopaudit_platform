import { Router } from "express";
import { monitoringController } from "./monitoring.controller";
import { authenticate } from "../../middleware/auth";
import { workspaceContext } from "../../middleware/workspace";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  configureMonitorsSchema,
  storeIdParam,
  monitorIdParam,
} from "./monitoring.schemas";

const router = Router();

router.use(authenticate);
router.use(asyncHandler(workspaceContext));

router.get("/", asyncHandler(monitoringController.list));

router.get(
  "/store/:storeId",
  validate(storeIdParam, "params"),
  asyncHandler(monitoringController.listForStore)
);
router.put(
  "/store/:storeId",
  validate(storeIdParam, "params"),
  validate(configureMonitorsSchema),
  asyncHandler(monitoringController.configure)
);

router.post(
  "/:id/run",
  validate(monitorIdParam, "params"),
  asyncHandler(monitoringController.runNow)
);
router.get(
  "/:id/history",
  validate(monitorIdParam, "params"),
  asyncHandler(monitoringController.history)
);

export default router;
