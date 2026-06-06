import type { Request, Response } from "express";
import { analyticsService } from "./analytics.service";

export const analyticsController = {
  async overview(req: Request, res: Response) {
    res.json(await analyticsService.overview(req.user!.sub));
  },
  async scoreTrend(req: Request, res: Response) {
    res.json({ trend: await analyticsService.scoreTrend(req.user!.sub) });
  },
  async issuesByType(req: Request, res: Response) {
    res.json({ items: await analyticsService.issuesByType(req.user!.sub) });
  },
};
