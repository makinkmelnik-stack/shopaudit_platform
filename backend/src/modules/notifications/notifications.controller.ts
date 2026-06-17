import type { Request, Response } from "express";
import { notificationsService } from "./notifications.service";

export const notificationsController = {
  async list(req: Request, res: Response) {
    res.json({ channels: await notificationsService.list(req.user!.sub) });
  },

  async create(req: Request, res: Response) {
    const channel = await notificationsService.create(req.user!.sub, req.body);
    res.status(201).json({ channel });
  },

  async update(req: Request, res: Response) {
    const channel = await notificationsService.update(req.user!.sub, req.params.id, req.body);
    res.json({ channel });
  },

  async remove(req: Request, res: Response) {
    await notificationsService.remove(req.user!.sub, req.params.id);
    res.status(204).send();
  },

  async test(req: Request, res: Response) {
    res.json(await notificationsService.test(req.user!.sub, req.params.id));
  },
};
