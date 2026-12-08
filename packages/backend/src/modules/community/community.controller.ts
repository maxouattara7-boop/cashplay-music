import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { communityService } from './community.service';
import { requireAuth, AuthRequest } from '../auth/auth.middleware';
import { appConfig } from '../../config/env';

export const communityRouter = Router();

function extractOptionalUserId(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  try {
    const payload = jwt.verify(header.slice(7), appConfig.jwt.secret) as { userId?: string };
    return payload.userId;
  } catch {
    return undefined;
  }
}

communityRouter.get('/posts', async (req: Request, res: Response) => {
  try {
    const viewerUserId = extractOptionalUserId(req);
    const posts = await communityService.listPosts(viewerUserId);
    const eligibility = viewerUserId
      ? await communityService.checkParticipationEligibility(viewerUserId)
      : { eligible: false, reason: 'Connectez-vous pour participer à la communauté.' };
    res.status(200).json({ posts, eligibility });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

communityRouter.post('/posts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const post = await communityService.createPost(
      req.user!.userId,
      req.body.content,
      req.body.imageUrl,
      req.body.parentId
    );
    res.status(201).json({ post });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

communityRouter.post('/posts/:id/like', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await communityService.toggleLike(req.user!.userId, String(req.params.id));
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

communityRouter.delete('/posts/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await communityService.deletePost(req.user!.userId, String(req.params.id));
    res.status(200).json(result);
  } catch (error: any) {
    res.status(403).json({ error: error.message });
  }
});

communityRouter.get('/profile/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await communityService.getMyMelomaneProfile(req.user!.userId);
    res.status(200).json({ profile });
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

communityRouter.patch('/profile/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const updated = await communityService.updateMyAvatar(req.user!.userId, req.body.avatarUrl || '');
    res.status(200).json({ profile: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
