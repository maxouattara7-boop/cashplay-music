import { Router, Request, Response } from 'express';
import { platformService } from './platform.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const platformRouter = Router();

// Public: genres musicaux avec nombre de chansons
platformRouter.get('/genres', async (_req: Request, res: Response) => {
  try {
    const genres = await platformService.getGenresWithCounts();
    res.status(200).json({ genres });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Admin: ajouter ou renommer un genre musical
platformRouter.post(
  '/admin/genres',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const genre = await platformService.addGenre(req.body.name);
      res.status(201).json({ genre });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

platformRouter.patch(
  '/admin/genres/:id',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const genre = await platformService.renameGenre(req.params.id as string, req.body.name);
      res.status(200).json({ genre });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Public: logos partenaires "ILS NOUS FONT CONFIANCE"
platformRouter.get('/partners', async (_req: Request, res: Response) => {
  try {
    const partners = await platformService.getPartnerLogos();
    res.status(200).json({ partners });
  } catch {
    res.status(200).json({ partners: [] });
  }
});

platformRouter.post(
  '/admin/partners',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const partner = await platformService.addPartnerLogo(
        req.body.name,
        req.body.logoUrl,
        req.body.websiteUrl
      );
      res.status(201).json({ partner });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

platformRouter.delete(
  '/admin/partners/:id',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await platformService.deletePartnerLogo(req.params.id as string);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Admin: déclencher l'envoi du bilan hebdomadaire Artistes & Labels
platformRouter.post(
  '/admin/weekly-digest',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (_req: AuthRequest, res: Response) => {
    try {
      const result = await platformService.sendWeeklyArtistLabelDigests();
      res.status(200).json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);
