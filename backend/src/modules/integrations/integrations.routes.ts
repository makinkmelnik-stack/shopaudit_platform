import { Router } from "express";
import { integrationsController } from "./integrations.controller";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { storeIdParam, linkStoreSchema } from "./integrations.schemas";

const router = Router();

// Public — Google redirects the browser here (state carries the signed userId).
router.get("/google/callback", asyncHandler(integrationsController.callback));

// Everything else requires auth.
router.use(authenticate);

router.get("/google/auth-url", asyncHandler(integrationsController.authUrl));
router.get("/google/status", asyncHandler(integrationsController.status));
router.delete("/google", asyncHandler(integrationsController.disconnect));
router.get("/google/sources", asyncHandler(integrationsController.sources));

router.put(
  "/google/stores/:storeId",
  validate(storeIdParam, "params"),
  validate(linkStoreSchema),
  asyncHandler(integrationsController.linkStore)
);
router.get(
  "/google/overview/:storeId",
  validate(storeIdParam, "params"),
  asyncHandler(integrationsController.overview)
);

export default router;
