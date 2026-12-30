import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { trackService } from './track.service';
import { releaseService } from '../releases/release.service';
import { requireAuth, requireRole, AuthRequest } from '../auth/auth.middleware';
import { appConfig } from '../../config/env';
import { UserRole } from '@prisma/client';
import { resolveRequestLocation } from '../../utils/geo.util';

export const trackRouter = Router();
export const releaseRouter = Router();
export const artistRouter = Router();

// Routes publiques Catalogue
trackRouter.get('/', async (req: Request, res: Response) => {
  try {
    const { genre, search, limit } = req.query;
    let viewerUserId: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.slice(7), appConfig.jwt.secret) as { userId?: string };
        viewerUserId = decoded.userId;
      } catch {
        // ignore optional invalid token
      }
    }
    const tracks = await trackService.getPublicTracks({
      genre: genre as string,
      search: search as string,
      limit: limit ? Number(limit) : undefined,
      viewerUserId,
    });
    res.status(200).json({ tracks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Bibliothèque personnelle de l'auditeur connecté
trackRouter.get('/library/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const purchases = await trackService.getMyPurchasedTracks(req.user!.userId);
    res.status(200).json({ purchases });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Recommandations personnalisées selon achats précédents
trackRouter.get('/recommendations', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const tracks = await trackService.getRecommendations(req.user!.userId);
    res.status(200).json({ tracks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

trackRouter.delete('/comments/:commentId', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await trackService.deleteComment(
      req.user!.userId,
      req.params.commentId as string
    );
    res.status(200).json(result);
  } catch (error: any) {
    res.status(403).json({ error: error.message });
  }
});

trackRouter.post('/comments/:commentId/like', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await trackService.toggleCommentLike(
      req.user!.userId,
      req.params.commentId as string
    );
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Tableau de bord Artiste connecté
trackRouter.get('/artist/me', requireAuth, requireRole(UserRole.ARTIST), async (req: AuthRequest, res: Response) => {
  try {
    const dashboard = await trackService.getArtistDashboardData(req.user!.userId);
    res.status(200).json(dashboard);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

trackRouter.post('/:id/stream', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const location = await resolveRequestLocation(req).catch(() => ({
      city: null,
      country: null,
    }));
    const result = await trackService.incrementStreamCount(
      req.params.id as string,
      req.user!.userId,
      location
    );
    res.status(200).json(result);
  } catch (error: any) {
    const status = error.message?.includes('Achat requis') ? 403 : 404;
    res.status(status).json({ error: error.message });
  }
});

trackRouter.post('/:id/view', async (req: Request, res: Response) => {
  try {
    const result = await trackService.incrementViewCount(req.params.id as string);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

trackRouter.post('/:id/like', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await trackService.toggleTrackLike(
      req.params.id as string,
      req.user!.userId
    );
    res.status(200).json(result);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

trackRouter.get('/:id/comments', async (req: Request, res: Response) => {
  try {
    let viewerUserId: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.slice(7), appConfig.jwt.secret) as { userId?: string };
        viewerUserId = decoded.userId;
      } catch {
        // ignore invalid optional token
      }
    }
    const comments = await trackService.getComments(req.params.id as string, viewerUserId);
    res.status(200).json({ comments });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

trackRouter.post('/:id/comments', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const comment = await trackService.addComment(
      req.params.id as string,
      req.user!.userId,
      req.body.content,
      req.body.parentId
    );
    res.status(201).json({ comment });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

trackRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const track = await trackService.getTrackById(id);
    res.status(200).json(track);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// Ajout d'une piste (Artiste ou Label)
trackRouter.post('/', requireAuth, requireRole(UserRole.ARTIST, UserRole.LABEL), async (req: AuthRequest, res: Response) => {
  try {
    const track = await trackService.createTrack(req.user!.userId, req.body);
    res.status(201).json({ track });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Catalogue public des sorties (dont Préventes J-14)
releaseRouter.get('/', async (req: Request, res: Response) => {
  try {
    const { preOrder, search } = req.query;
    const releases = await releaseService.getPublicReleases({
      preOrder: preOrder === 'true' ? true : preOrder === 'false' ? false : undefined,
      search: search as string,
    });
    res.status(200).json({ releases });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Création d'un projet / Release (Single, EP, Album)
releaseRouter.post('/', requireAuth, requireRole(UserRole.ARTIST, UserRole.LABEL), async (req: AuthRequest, res: Response) => {
  try {
    const release = await releaseService.createRelease(req.user!.userId, req.user!.role, req.body);
    res.status(201).json({ release });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

releaseRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const release = await releaseService.getReleaseById(id);
    res.status(200).json(release);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// Routes Artistes (recherche featuring, profil public, mise à jour profil & carte BBDA/BURIDA)
artistRouter.get('/search', async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string) || '';
    const artists = await trackService.searchArtists(q);
    res.status(200).json({ artists });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

artistRouter.get('/:id/public', async (req: Request, res: Response) => {
  try {
    const profile = await trackService.getPublicArtistProfile(req.params.id as string);
    res.status(200).json({ artist: profile });
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

artistRouter.patch(
  '/me/profile',
  requireAuth,
  requireRole(UserRole.ARTIST),
  async (req: AuthRequest, res: Response) => {
    try {
      const updated = await trackService.updateMyArtistProfile(req.user!.userId, req.body);
      res.status(200).json({ artist: updated });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

artistRouter.post('/:id/support', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await trackService.supportArtist(
      req.user!.userId,
      req.params.id as string,
      Number(req.body.amountXOF),
      req.body.paymentMethod,
      req.body.message
    );
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
