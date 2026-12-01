import { Router, Response } from 'express';
import { labelService } from './label.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const labelRouter = Router();

labelRouter.use(requireAuth, requireRole(UserRole.LABEL));

labelRouter.get('/me', async (req: AuthRequest, res: Response) => {
  try {
    const dashboard = await labelService.getLabelDashboard(req.user!.userId);
    res.status(200).json(dashboard);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

labelRouter.post('/roster', async (req: AuthRequest, res: Response) => {
  try {
    const relation = await labelService.addArtistToRoster(req.user!.userId, req.body);
    res.status(201).json({ relation });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

labelRouter.patch('/roster/:id', async (req: AuthRequest, res: Response) => {
  try {
    const relation = await labelService.updateRosterSplit(
      req.user!.userId,
      req.params.id as string,
      req.body.artistSplitPct
    );
    res.status(200).json({ relation });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
