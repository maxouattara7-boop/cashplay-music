import { Router, Request, Response } from 'express';
import { alloMusicService } from './allomusic.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const alloMusicRouter = Router();

// Statut public du service Allo Music
alloMusicRouter.get('/status', async (_req: Request, res: Response) => {
  try {
    const status = await alloMusicService.getServiceStatus();
    res.status(200).json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Espace de gestion Allo Music
alloMusicRouter.get(
  '/dashboard',
  requireAuth,
  requireRole(UserRole.ALLOMUSIC),
  async (_req: AuthRequest, res: Response) => {
    try {
      const data = await alloMusicService.getDashboard();
      res.status(200).json(data);
    } catch (error: any) {
      res.status(403).json({ error: error.message });
    }
  }
);

alloMusicRouter.post(
  '/requests/:id/validate',
  requireAuth,
  requireRole(UserRole.ALLOMUSIC),
  async (req: AuthRequest, res: Response) => {
    try {
      const updated = await alloMusicService.validateRequest(
        req.params.id as string,
        req.body.message
      );
      res.status(200).json({ request: updated });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

alloMusicRouter.post(
  '/payouts',
  requireAuth,
  requireRole(UserRole.ALLOMUSIC),
  async (req: AuthRequest, res: Response) => {
    try {
      const payout = await alloMusicService.requestPayout(
        req.body.amountXOF,
        req.body.phoneNumber,
        req.body.paymentMethod
      );
      res.status(201).json({ payout });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Routes Admin pour superviser Allo Music
alloMusicRouter.get(
  '/admin/overview',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (_req: AuthRequest, res: Response) => {
    try {
      const data = await alloMusicService.getAdminOverview();
      res.status(200).json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

alloMusicRouter.patch(
  '/admin/service-status',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const account = await alloMusicService.toggleServiceSuspend(Boolean(req.body.suspended));
      res.status(200).json({ account });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

alloMusicRouter.patch(
  '/admin/account-status',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const account = await alloMusicService.toggleAccountSuspend(Boolean(req.body.suspended));
      res.status(200).json({ account });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

alloMusicRouter.patch(
  '/admin/payouts/:id',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const payout = await alloMusicService.processPayout(
        req.params.id as string,
        req.body.status,
        req.body.rejectionReason
      );
      res.status(200).json({ payout });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);
