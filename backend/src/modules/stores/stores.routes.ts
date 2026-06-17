import { Router } from "express";
import { storesController } from "./stores.controller";
import { authenticate } from "../../middleware/auth";
import { workspaceContext } from "../../middleware/workspace";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { paginationQuerySchema } from "../../utils/pagination";
import {
  createStoreSchema,
  updateStoreSchema,
  storeIdParam,
} from "./stores.schemas";

const router = Router();

router.use(authenticate);
router.use(asyncHandler(workspaceContext));

router.get("/", validate(paginationQuerySchema, "query"), asyncHandler(storesController.list));
router.post("/", validate(createStoreSchema), asyncHandler(storesController.create));
router.get("/:id", validate(storeIdParam, "params"), asyncHandler(storesController.getOne));
router.patch(
  "/:id",
  validate(storeIdParam, "params"),
  validate(updateStoreSchema),
  asyncHandler(storesController.update)
);
router.delete("/:id", validate(storeIdParam, "params"), asyncHandler(storesController.remove));

export default router;
