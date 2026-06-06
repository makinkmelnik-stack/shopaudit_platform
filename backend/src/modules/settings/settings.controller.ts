import type { Request, Response } from "express";
import { settingsService } from "./settings.service";

export const settingsController = {
  async updateProfile(req: Request, res: Response) {
    const user = await settingsService.updateProfile(req.user!.sub, req.body);
    res.json({ user });
  },
  async changePassword(req: Request, res: Response) {
    const result = await settingsService.changePassword(req.user!.sub, req.body);
    res.json(result);
  },
};
