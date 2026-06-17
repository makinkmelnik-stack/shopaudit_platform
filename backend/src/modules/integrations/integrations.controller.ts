import type { Request, Response } from "express";
import { env } from "../../config/env";
import { logger } from "../../lib/logger";
import { integrationsService } from "./integrations.service";

const FRONTEND_INTEGRATIONS = `${env.APP_URL}/dashboard/integrations`;

export const integrationsController = {
  async authUrl(req: Request, res: Response) {
    const url = await integrationsService.getAuthUrl(req.user!.sub);
    res.json({ url });
  },

  /**
   * OAuth redirect target — hit by Google in the browser (no JWT). Always
   * redirects back to the frontend with a success/error flag.
   */
  async callback(req: Request, res: Response) {
    const { code, state, error } = req.query as Record<string, string | undefined>;
    if (error || !code || !state) {
      return res.redirect(`${FRONTEND_INTEGRATIONS}?error=${encodeURIComponent(error || "missing_code")}`);
    }
    try {
      await integrationsService.handleCallback(code, state);
      res.redirect(`${FRONTEND_INTEGRATIONS}?connected=1`);
    } catch (err) {
      logger.error("google_callback_failed", { err: String(err) });
      res.redirect(`${FRONTEND_INTEGRATIONS}?error=callback_failed`);
    }
  },

  async status(req: Request, res: Response) {
    res.json(await integrationsService.status(req.user!.sub));
  },

  async disconnect(req: Request, res: Response) {
    await integrationsService.disconnect(req.user!.sub);
    res.status(204).send();
  },

  async sources(req: Request, res: Response) {
    res.json(await integrationsService.listSources(req.user!.sub));
  },

  async linkStore(req: Request, res: Response) {
    const store = await integrationsService.linkStore(
      req.user!.sub,
      req.params.storeId,
      req.body.gscSiteUrl ?? null,
      req.body.ga4PropertyId ?? null
    );
    res.json({ store });
  },

  async overview(req: Request, res: Response) {
    res.json(await integrationsService.overview(req.user!.sub, req.params.storeId));
  },
};
