import { Router } from "express";
import { auditsController } from "./audits.controller";
import { authenticate } from "../../middleware/auth";
import { workspaceContext } from "../../middleware/workspace";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  startAuditSchema,
  quickAuditSchema,
  auditIdParam,
  auditListQuery,
  issueListQuery,
  updateIssueSchema,
  pageSpeedSchema,
} from "./audits.schemas";

const router = Router();

// Public landing-page quick check (rate-limited at app level).
router.post("/quick", validate(quickAuditSchema), asyncHandler(auditsController.quick));

// Everything below requires auth (+ optional team-workspace context).
router.use(authenticate);
router.use(asyncHandler(workspaceContext));

router.get("/", validate(auditListQuery, "query"), asyncHandler(auditsController.list));
router.post("/", validate(startAuditSchema), asyncHandler(auditsController.start));
router.get("/:id", validate(auditIdParam, "params"), asyncHandler(auditsController.getOne));
router.get(
  "/:id/issues",
  validate(auditIdParam, "params"),
  validate(issueListQuery, "query"),
  asyncHandler(auditsController.issues)
);
router.get(
  "/:id/changes",
  validate(auditIdParam, "params"),
  asyncHandler(auditsController.changes)
);
router.get(
  "/:id/summary",
  validate(auditIdParam, "params"),
  asyncHandler(auditsController.summary)
);
router.get(
  "/:id/pdf",
  validate(auditIdParam, "params"),
  asyncHandler(auditsController.pdf)
);
router.patch(
  "/issues/:issueId",
  validate(updateIssueSchema),
  asyncHandler(auditsController.updateIssue)
);
router.post(
  "/pagespeed",
  validate(pageSpeedSchema),
  asyncHandler(auditsController.pageSpeed)
);

export default router;
