import { Router } from "express";
import { settingsController } from "./settings.controller";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { updateProfileSchema, changePasswordSchema } from "./settings.schemas";

const router = Router();

router.use(authenticate);
router.patch("/profile", validate(updateProfileSchema), asyncHandler(settingsController.updateProfile));
router.patch("/password", validate(changePasswordSchema), asyncHandler(settingsController.changePassword));

export default router;
