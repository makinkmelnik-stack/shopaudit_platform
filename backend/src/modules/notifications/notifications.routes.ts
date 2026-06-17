import { Router } from "express";
import { notificationsController } from "./notifications.controller";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  createChannelSchema,
  updateChannelSchema,
  channelIdParam,
} from "./notifications.schemas";

const router = Router();

router.use(authenticate);

router.get("/", asyncHandler(notificationsController.list));
router.post("/", validate(createChannelSchema), asyncHandler(notificationsController.create));
router.put(
  "/:id",
  validate(channelIdParam, "params"),
  validate(updateChannelSchema),
  asyncHandler(notificationsController.update)
);
router.delete("/:id", validate(channelIdParam, "params"), asyncHandler(notificationsController.remove));
router.post("/:id/test", validate(channelIdParam, "params"), asyncHandler(notificationsController.test));

export default router;
