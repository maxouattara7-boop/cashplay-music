import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { playlistService } from './playlist.service';
import { requireAuth, requireRole } from '../auth/auth.middleware';
import { appConfig } from '../../config/env';
import { UserRole } from '@prisma/client';

export const playlistRouter = Router();

function extractOptionalUserId(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], appConfig.jwt.secret) as any;
    return decoded?.userId;
  } catch {
    return undefined;
  }
}

playlistRouter.get('/', async (req: Request, res: Response) => {
  try {
    const userId = extractOptionalUserId(req);
    const playlists = await playlistService.getPublicPlaylists(userId);
    res.status(200).json({ playlists });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

playlistRouter.get(
  '/admin',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (_req, res: Response) => {
    try {
      const playlists = await playlistService.getAdminPlaylists();
      res.status(200).json({ playlists });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

playlistRouter.post(
  '/admin',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req, res: Response) => {
    try {
      const playlist = await playlistService.createSpecialPlaylist(req.body);
      res.status(201).json({ playlist });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

playlistRouter.patch(
  '/admin/:id',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req, res: Response) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const playlist = await playlistService.updatePlaylist(id, req.body);
      res.status(200).json({ playlist });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

playlistRouter.delete(
  '/admin/:id',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req, res: Response) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const result = await playlistService.deletePlaylist(id);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);
