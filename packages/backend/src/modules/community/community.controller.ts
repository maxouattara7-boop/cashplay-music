import { Router, Request, Response } from 'express';
import { communityService } from './community.service';
import { requireAuth, AuthRequest } from '../auth/auth.middleware';

export const communityRouter = Router();

communityRouter.get('/posts', async (_req: Request, res: Response) => {
  try {
    const posts = await communityService.listPosts();
    res.status(200).json({ posts });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

communityRouter.post('/posts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const post = await communityService.createPost(
      req.user!.userId,
      req.body.content,
      req.body.imageUrl
    );
    res.status(201).json({ post });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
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
