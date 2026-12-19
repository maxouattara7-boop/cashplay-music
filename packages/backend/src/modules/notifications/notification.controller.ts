import { Router, Response } from 'express';
import { notificationService } from './notification.service';
import { requireAuth, AuthRequest } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

notificationRouter.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await notificationService.getMyNotifications(
      req.user!.userId,
      req.user!.role as UserRole
    );
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

notificationRouter.post('/self', async (req: AuthRequest, res: Response) => {
  try {
    const { title, message, type, linkUrl } = req.body || {};
    if (!title || !message) {
      res.status(400).json({ error: 'Titre et message requis' });
      return;
    }
    const notification = await notificationService.createUserNotification({
      userId: req.user!.userId,
      title,
      message,
      type,
      linkUrl,
    });
    res.status(201).json({ notification });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

notificationRouter.patch('/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await notificationService.markAsRead(req.user!.userId, id);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

notificationRouter.patch('/read-all', async (req: AuthRequest, res: Response) => {
  try {
    const result = await notificationService.markAllAsRead(req.user!.userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
