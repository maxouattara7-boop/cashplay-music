import { Router, Response } from 'express';
import { prisma } from '../../database/prisma.service';
import { purgeDemoData } from '../../database/seed';
import { adminService } from './admin.service';
import { notificationService } from '../notifications/notification.service';
import { distributionExportService } from './distribution-export.service';
import { releaseService } from '../releases/release.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { UserRole, ReleaseStatus } from '@prisma/client';

export const adminRouter = Router();

// Toutes les routes admin exigent obligatoirement le rôle ADMIN
adminRouter.use(requireAuth, requireRole(UserRole.ADMIN));

adminRouter.get('/stats', async (_req: AuthRequest, res: Response) => {
  try {
    const stats = await adminService.getGlobalStats();
    res.status(200).json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.post('/purge-demo-data', async (req: AuthRequest, res: Response) => {
  try {
    const result = await purgeDemoData(req.user!.userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.post('/admins', async (req: AuthRequest, res: Response) => {
  try {
    const admin = await adminService.createAdminUser(req.user!.userId, req.body || {});
    res.status(201).json({ admin });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/releases/pending', async (_req: AuthRequest, res: Response) => {
  try {
    const releases = await adminService.getPendingReleases();
    res.status(200).json({ releases });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.get('/releases', async (req: AuthRequest, res: Response) => {
  try {
    const status = req.query.status as ReleaseStatus | undefined;
    const releases = await adminService.getAllReleases(status);
    res.status(200).json({ releases });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.patch('/releases/:id/moderate', async (req: AuthRequest, res: Response) => {
  try {
    const updated = await adminService.moderateRelease(
      req.user!.userId,
      req.params.id as string,
      req.body
    );
    res.status(200).json({ release: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.delete('/releases/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await adminService.deleteRelease(req.user!.userId, req.params.id as string);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.patch('/releases/:id/dsp', async (req: AuthRequest, res: Response) => {
  try {
    const updated = await adminService.updateReleaseDspStatus(
      req.user!.userId,
      req.params.id as string,
      req.body
    );
    res.status(200).json({ release: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/releases/:id/export', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const release = await releaseService.getReleaseById(id);
    const manifest = distributionExportService.generateDeliveryManifest(release);
    res.status(200).json(manifest);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

adminRouter.get('/payouts', async (_req: AuthRequest, res: Response) => {
  try {
    const payouts = await adminService.getAllPayouts();
    res.status(200).json({ payouts });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.post('/payouts/:id/process', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { action, reason } = req.body;
    const result = await adminService.processPayout(id, action, reason, req.user!.userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/orders', async (_req: AuthRequest, res: Response) => {
  try {
    const orders = await adminService.getAllOrders();
    res.status(200).json({ orders });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const { role, search } = req.query;
    const users = await adminService.getAllUsers({
      role: role as UserRole | undefined,
      search: search as string | undefined,
    });
    res.status(200).json({ users });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.patch('/users/:id', async (req: AuthRequest, res: Response) => {
  try {
    const updated = await adminService.updateUserAccount(
      req.user!.userId,
      req.params.id as string,
      req.body
    );
    res.status(200).json({ user: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.patch('/artists/:id/verify', async (req: AuthRequest, res: Response) => {
  try {
    const artist = await prisma.artistProfile.update({
      where: { id: req.params.id as string },
      data: { isVerifiedArtist: Boolean(req.body.isVerifiedArtist) },
    });
    await adminService.logAudit(
      req.user!.userId,
      artist.isVerifiedArtist ? 'ARTIST_CARD_VERIFIED' : 'ARTIST_CARD_REVOKED',
      'ARTIST',
      artist.id,
      artist.stageName
    );
    res.status(200).json({ artist });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/audit-logs', async (_req: AuthRequest, res: Response) => {
  try {
    const logs = await adminService.getAuditLogs();
    res.status(200).json({ logs });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.put('/ads', async (req: AuthRequest, res: Response) => {
  try {
    const ad = await adminService.updateActiveAd(req.user!.userId, req.body);
    res.status(200).json({ ad });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.delete('/ads', async (req: AuthRequest, res: Response) => {
  try {
    const result = await adminService.deleteActiveAd(req.user!.userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/rewards', async (req: AuthRequest, res: Response) => {
  try {
    const days = Number(req.query.days) || 30;
    const rewards = await adminService.getRewardsLeaderboard(days);
    res.status(200).json(rewards);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.post('/creators', async (req: AuthRequest, res: Response) => {
  try {
    const user = await adminService.adminCreateCreator(req.user!.userId, req.body);
    res.status(201).json({ user });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.post('/releases', async (req: AuthRequest, res: Response) => {
  try {
    const release = await adminService.adminPublishRelease(req.user!.userId, req.body);
    res.status(201).json({ release });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.post('/releases/:id/settle', async (req: AuthRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const release = await adminService.settleDeferredRelease(req.user!.userId, id);
    res.status(200).json({ release });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/ads/campaigns', async (_req: AuthRequest, res: Response) => {
  try {
    const campaigns = await adminService.getAdCampaignsForAdmin();
    res.status(200).json({ campaigns });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.patch('/ads/campaigns/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const approve = Boolean(req.body?.approve);
    const campaign = await adminService.reviewAdCampaign(req.user!.userId, id, approve);
    res.status(200).json({ campaign });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.post('/notifications/broadcast', async (req: AuthRequest, res: Response) => {
  try {
    const { title, message, targetRole, linkUrl } = req.body || {};
    if (!title?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Titre et message requis.' });
      return;
    }
    const result = await notificationService.broadcastToAllUsers({
      title: title.trim(),
      message: message.trim(),
      targetRole: targetRole || 'ALL',
      linkUrl: linkUrl?.trim() || undefined,
    });
    await adminService.logAudit(
      req.user!.userId,
      'ADMIN_BROADCAST_PUSH',
      'NOTIFICATION',
      'global',
      `${title.trim()} (${result.sentCount} destinataires)`
    );
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.get('/moderation/messages', async (_req: AuthRequest, res: Response) => {
  try {
    const data = await adminService.getCommunityAndCommentsForAdmin();
    res.status(200).json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

adminRouter.delete('/moderation/posts/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await adminService.adminDeleteCommunityPost(
      req.user!.userId,
      req.params.id as string
    );
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.delete('/moderation/comments/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await adminService.adminDeleteTrackComment(
      req.user!.userId,
      req.params.id as string
    );
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

adminRouter.delete('/users/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await adminService.adminDeleteUser(req.user!.userId, req.params.id as string);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
