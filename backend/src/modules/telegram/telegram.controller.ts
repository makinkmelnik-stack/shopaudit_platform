import type { Request, Response } from "express";
import { telegramService } from "./telegram.service";

export const telegramController = {
  async sendReport(req: Request, res: Response) {
    const result = await telegramService.sendReport(
      req.user!.sub,
      req.body.auditId,
      req.body.contact
    );
    res.json(result);
  },
};
