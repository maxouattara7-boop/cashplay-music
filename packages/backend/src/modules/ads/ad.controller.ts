import { Router, Request, Response } from 'express';
import { adService } from './ad.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const adRouter = Router();

adRouter.get('/active', async (_req: Request, res: Response) => {
  try {
    const ad = await adService.getActiveAd();
    res.status(200).json({ ad });
  } catch {
    res.status(200).json({ ad: null });
  }
});

adRouter.get(
  '/my-campaigns',
  requireAuth,
  requireRole(UserRole.ARTIST, UserRole.LABEL, UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const campaigns = await adService.getMyCampaigns(req.user!.userId);
      res.status(200).json({ campaigns });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

adRouter.post(
  '/campaigns',
  requireAuth,
  requireRole(UserRole.ARTIST, UserRole.LABEL, UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const campaign = await adService.createCampaign(req.user!.userId, req.body);
      res.status(201).json({ campaign });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

adRouter.post(
  '/campaigns/:id/relaunch',
  requireAuth,
  requireRole(UserRole.ARTIST, UserRole.LABEL, UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const campaign = await adService.relaunchCampaign(req.user!.userId, id, req.body);
      res.status(201).json({ campaign });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);
