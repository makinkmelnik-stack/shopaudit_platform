import type { Request, Response } from "express";
import { apiKeysService } from "./apikeys.service";

export const apiKeysController = {
  async list(req: Request, res: Response) {
    res.json({ keys: await apiKeysService.list(req.user!.sub) });
  },

  async create(req: Request, res: Response) {
    const result = await apiKeysService.create(req.user!.sub, req.body.name);
    // `key` is the only time the full secret is ever exposed.
    res.status(201).json(result);
  },

  async revoke(req: Request, res: Response) {
    await apiKeysService.revoke(req.user!.sub, req.params.id);
    res.status(204).send();
  },
};
