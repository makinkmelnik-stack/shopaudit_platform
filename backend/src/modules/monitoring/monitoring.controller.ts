import type { Request, Response } from "express";
import { monitoringService } from "./monitoring.service";

export const monitoringController = {
  async list(req: Request, res: Response) {
    const monitors = await monitoringService.listForUser(req.user!.sub);
    res.json({ monitors });
  },

  async listForStore(req: Request, res: Response) {
    const monitors = await monitoringService.listForStore(
      req.user!.sub,
      req.params.storeId
    );
    res.json({ monitors });
  },

  async configure(req: Request, res: Response) {
    const monitors = await monitoringService.configure(
      req.user!.sub,
      req.params.storeId,
      req.body
    );
    res.json({ monitors });
  },

  async runNow(req: Request, res: Response) {
    const monitor = await monitoringService.runNow(req.user!.sub, req.params.id);
    res.json({ monitor });
  },

  async history(req: Request, res: Response) {
    const checks = await monitoringService.history(req.user!.sub, req.params.id);
    res.json({ checks });
  },
};
