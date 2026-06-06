import { Router } from "express";
import { z } from "zod";
import { adminService } from "./admin.service";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { paginationQuerySchema } from "../../utils/pagination";
import type { PaginationQuery } from "../../utils/pagination";

const setRoleSchema = z.object({
  role: z.enum(["FREE", "PRO", "AGENCY", "ADMIN"]),
});
const userIdParam = z.object({ id: z.string().cuid() });

const router = Router();

// All admin routes require an authenticated ADMIN.
router.use(authenticate, authorize("ADMIN"));

router.get(
  "/users",
  validate(paginationQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    res.json(await adminService.listUsers(req.query as unknown as PaginationQuery));
  })
);

router.patch(
  "/users/:id/role",
  validate(userIdParam, "params"),
  validate(setRoleSchema),
  asyncHandler(async (req, res) => {
    const user = await adminService.setRole(req.params.id, req.body.role);
    res.json({ user });
  })
);

export default router;
