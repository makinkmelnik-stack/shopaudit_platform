import type { Request, Response } from "express";
import { storesService } from "./stores.service";
import type { PaginationQuery } from "../../utils/pagination";

export const storesController = {
  async list(req: Request, res: Response) {
    const result = await storesService.list(
      req.user!.sub,
      req.query as unknown as PaginationQuery
    );
    res.json(result);
  },

  async getOne(req: Request, res: Response) {
    const store = await storesService.getById(req.user!.sub, req.params.id);
    res.json({ store });
  },

  async create(req: Request, res: Response) {
    const store = await storesService.create(req.user!.sub, req.body);
    res.status(201).json({ store });
  },

  async update(req: Request, res: Response) {
    const store = await storesService.update(req.user!.sub, req.params.id, req.body);
    res.json({ store });
  },

  async remove(req: Request, res: Response) {
    await storesService.remove(req.user!.sub, req.params.id);
    res.status(204).send();
  },
};
