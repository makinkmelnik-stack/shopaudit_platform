import { Router } from "express";
import { telegramController } from "./telegram.controller";
import { authenticate } from "../../middleware/auth";
import { workspaceContext } from "../../middleware/workspace";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendReportSchema } from "./telegram.schemas";

const router = Router();

router.use(authenticate);
router.use(asyncHandler(workspaceContext));
router.post("/send", validate(sendReportSchema), asyncHandler(telegramController.sendReport));

export default router;
