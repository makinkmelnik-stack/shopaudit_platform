import { Router } from "express";
import { auditsController } from "./audits.controller";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  startAuditSchema,
  quickAuditSchema,
  auditIdParam,
  auditListQuery,
  issueListQuery,
  updateIssueSchema,
} from "./audits.schemas";

const router = Router();

// Public landing-page quick check (rate-limited at app level).
router.post("/quick", validate(quickAuditSchema), asyncHandler(auditsController.quick));

// Everything below requires auth.
router.use(authenticate);

router.get("/", validate(auditListQuery, "query"), asyncHandler(auditsController.list));
router.post("/", validate(startAuditSchema), asyncHandler(auditsController.start));
router.get("/:id", validate(auditIdParam, "params"), asyncHandler(auditsController.getOne));
router.get(
  "/:id/issues",
  validate(auditIdParam, "params"),
  validate(issueListQuery, "query"),
  asyncHandler(auditsController.issues)
);
router.patch(
  "/issues/:issueId",
  validate(updateIssueSchema),
  asyncHandler(auditsController.updateIssue)
);

export default router;
