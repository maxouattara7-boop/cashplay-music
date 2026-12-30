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

adRouter.get('/audio/next', async (req: Request, res: Response) => {
  try {
    const genre = req.query.genre as string | undefined;
    const audioAd = await adService.getNextAudioAd(genre);
    res.status(200).json({ audioAd });
  } catch {
    res.status(200).json({ audioAd: null });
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

// Pubs Audio Artiste / Label
adRouter.get(
  '/audio/my',
  requireAuth,
  requireRole(UserRole.ARTIST, UserRole.LABEL, UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const audioAds = await adService.getMyAudioAds(req.user!.userId);
      res.status(200).json({ audioAds });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

adRouter.post(
  '/audio/campaigns',
  requireAuth,
  requireRole(UserRole.ARTIST, UserRole.LABEL, UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const audioAd = await adService.createAudioAdForTrack(
        req.user!.userId,
        req.body.trackId,
        req.body.weeksCount
      );
      res.status(201).json({ audioAd });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Admin: gestion Pub Audio & Bannière (remplacement image, remboursement)
adRouter.get(
  '/audio/admin',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (_req: AuthRequest, res: Response) => {
    try {
      const audioAds = await adService.getAllAudioAdsAdmin();
      res.status(200).json({ audioAds });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

adRouter.post(
  '/audio/admin/spot',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const audioAd = await adService.createAdminAudioSpot(
        req.body.title,
        req.body.audioUrl,
        req.body.genre
      );
      res.status(201).json({ audioAd });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

adRouter.patch(
  '/audio/admin/:id/suspend',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await adService.suspendOrDeleteAudioAd(
        req.params.id as string,
        'SUSPEND'
      );
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

adRouter.delete(
  '/audio/admin/:id',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await adService.suspendOrDeleteAudioAd(
        req.params.id as string,
        'DELETE'
      );
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

adRouter.patch(
  '/admin/:id/image',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const updated = await adService.replaceBannerImage(
        req.params.id as string,
        req.body.imageUrl
      );
      res.status(200).json({ ad: updated });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

adRouter.delete(
  '/admin/:id/refund',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await adService.refundAndRemoveBanner(req.params.id as string);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);
