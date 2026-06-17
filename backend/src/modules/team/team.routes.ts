import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { teamService } from "./team.service";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";

const inviteSchema = z.object({
  email: z.string().email("Невірний email").max(200),
  role: z.enum(["EDITOR", "VIEWER"]).default("VIEWER"),
});
const roleSchema = z.object({ role: z.enum(["EDITOR", "VIEWER"]) });
const idParam = z.object({ id: z.string().cuid() });

const router = Router();

router.use(authenticate);

// ── Owner side ────────────────────────────────────────────────────────────────
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    res.json({ members: await teamService.listMembers(req.user!.sub) });
  })
);
router.post(
  "/",
  validate(inviteSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const member = await teamService.invite(req.user!.sub, req.body.email, req.body.role);
    res.status(201).json({ member });
  })
);
router.patch(
  "/:id",
  validate(idParam, "params"),
  validate(roleSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const member = await teamService.updateRole(req.user!.sub, req.params.id, req.body.role);
    res.json({ member });
  })
);
router.delete(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    await teamService.remove(req.user!.sub, req.params.id);
    res.status(204).send();
  })
);

// ── Member side ───────────────────────────────────────────────────────────────
router.get(
  "/memberships",
  asyncHandler(async (req: Request, res: Response) => {
    res.json({ memberships: await teamService.myMemberships(req.user!.sub) });
  })
);
router.post(
  "/memberships/:id/accept",
  validate(idParam, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    res.json({ membership: await teamService.accept(req.user!.sub, req.params.id) });
  })
);
router.delete(
  "/memberships/:id",
  validate(idParam, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    await teamService.leave(req.user!.sub, req.params.id);
    res.status(204).send();
  })
);

export default router;
