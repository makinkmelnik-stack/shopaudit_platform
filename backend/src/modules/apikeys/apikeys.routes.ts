import { Router } from "express";
import { apiKeysController } from "./apikeys.controller";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { createKeySchema, keyIdParam } from "./apikeys.schemas";

const router = Router();

router.use(authenticate);

router.get("/", asyncHandler(apiKeysController.list));
router.post("/", validate(createKeySchema), asyncHandler(apiKeysController.create));
router.delete("/:id", validate(keyIdParam, "params"), asyncHandler(apiKeysController.revoke));

export default router;
