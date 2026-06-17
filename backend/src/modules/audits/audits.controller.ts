import type { Request, Response } from "express";
import { auditsService } from "./audits.service";
import type { AuditListQuery, IssueListQuery } from "./audits.schemas";

export const auditsController = {
  async start(req: Request, res: Response) {
    const audit = await auditsService.start(req.user!.sub, req.body.storeId);
    res.status(202).json({ audit });
  },

  async list(req: Request, res: Response) {
    const result = await auditsService.list(
      req.user!.sub,
      req.query as unknown as AuditListQuery
    );
    res.json(result);
  },

  async getOne(req: Request, res: Response) {
    const audit = await auditsService.getById(req.user!.sub, req.params.id);
    res.json({ audit });
  },

  async issues(req: Request, res: Response) {
    const result = await auditsService.issues(
      req.user!.sub,
      req.params.id,
      req.query as unknown as IssueListQuery
    );
    res.json(result);
  },

  async changes(req: Request, res: Response) {
    const result = await auditsService.changes(req.user!.sub, req.params.id);
    res.json(result);
  },

  async summary(req: Request, res: Response) {
    const result = await auditsService.summary(req.user!.sub, req.params.id);
    res.json(result);
  },

  async pdf(req: Request, res: Response) {
    const { doc, filename } = await auditsService.pdfDocument(req.user!.sub, req.params.id);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    doc.pipe(res);
    doc.end();
  },

  async pageSpeed(req: Request, res: Response) {
    const result = await auditsService.pageSpeed(
      req.user!.sub,
      req.body.url,
      req.body.strategy
    );
    res.json({ result });
  },

  async updateIssue(req: Request, res: Response) {
    const issue = await auditsService.setIssueStatus(
      req.user!.sub,
      req.params.issueId,
      req.body.status
    );
    res.json({ issue });
  },

  // Public — landing page
  async quick(req: Request, res: Response) {
    const result = await auditsService.quick(req.body.url);
    res.status(201).json({ result });
  },
};
