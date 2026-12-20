import { Router, Response } from 'express';
import { prisma } from '../../database/prisma.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const suggestionRouter = Router();

suggestionRouter.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (message.length < 3) {
      res.status(400).json({ error: 'Veuillez saisir votre avis ou suggestion.' });
      return;
    }

    const suggestion = await prisma.userSuggestion.create({
      data: {
        userId: req.user!.userId,
        message,
      },
    });
    res.status(201).json({ suggestion });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

suggestionRouter.get(
  '/',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (_req: AuthRequest, res: Response) => {
    try {
      const suggestions = await prisma.userSuggestion.findMany({
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      });
      res.status(200).json({ suggestions });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);
