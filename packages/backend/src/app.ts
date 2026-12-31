import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { appConfig } from './config/env';
import { authRouter } from './modules/auth/auth.controller';
import { trackRouter, releaseRouter, artistRouter } from './modules/tracks/track.controller';
import { paymentRouter } from './modules/payments/payment.controller';
import { payoutRouter } from './modules/payouts/payout.controller';
import { affiliationRouter } from './modules/affiliations/affiliation.controller';
import { adminRouter } from './modules/admin/admin.controller';
import { labelRouter } from './modules/labels/label.controller';
import { communityRouter } from './modules/community/community.controller';
import { uploadRouter } from './modules/uploads/upload.controller';
import { notificationRouter } from './modules/notifications/notification.controller';
import { adRouter } from './modules/ads/ad.controller';
import { playlistRouter } from './modules/playlists/playlist.controller';
import { suggestionRouter } from './modules/suggestions/suggestion.controller';
import { currencyRouter } from './modules/currency/currency.controller';
import { alloMusicRouter } from './modules/allomusic/allomusic.controller';
import { alloMusicService } from './modules/allomusic/allomusic.service';
import { platformRouter } from './modules/platform/platform.controller';
import { platformService } from './modules/platform/platform.service';
import { adminService } from './modules/admin/admin.service';
import { requireAuth, AuthRequest } from './modules/auth/auth.middleware';
import { createRateLimiter } from './middlewares/security.middleware';

export const createApp = (): Express => {
  const app = express();

  app.use(helmet());
  const allowedOrigins = new Set([
    'https://cashplaymusic.com',
    'https://www.cashplaymusic.com',
    'https://cashplay-music.onrender.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no Origin header (native mobile apps, server-to-server, healthchecks)
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(
    express.json({
      limit: '60mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '60mb' }));

  // Endpoint de statut / healthcheck
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'OK',
      app: appConfig.appName,
      timestamp: new Date().toISOString(),
      currency: appConfig.currency,
      version: '1.0.0'
    });
  });

  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
  });
  const adminConsoleRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Trop de tentatives sur le portail administrateur. Réessayez dans 15 minutes.',
  });
  const socialRateLimiter = createRateLimiter({
    windowMs: 2 * 60 * 1000,
    max: 25,
    message: 'Envoi trop rapide. Veuillez patienter un instant.',
  });

  // Modules API v1
  app.use(`${appConfig.apiPrefix}/auth/console-portal`, adminConsoleRateLimiter);
  app.use(`${appConfig.apiPrefix}/auth`, authRateLimiter, authRouter);
  app.use(`${appConfig.apiPrefix}/tracks`, trackRouter);
  app.use(`${appConfig.apiPrefix}/releases`, releaseRouter);
  app.use(`${appConfig.apiPrefix}/artists`, artistRouter);
  app.use(`${appConfig.apiPrefix}/payments`, paymentRouter);
  app.use(`${appConfig.apiPrefix}/payouts`, payoutRouter);
  app.use(`${appConfig.apiPrefix}/affiliations`, affiliationRouter);
  app.use(`${appConfig.apiPrefix}/admin`, adminRouter);
  app.use(`${appConfig.apiPrefix}/labels`, labelRouter);
  app.use(`${appConfig.apiPrefix}/community`, socialRateLimiter, communityRouter);
  app.use(`${appConfig.apiPrefix}/uploads`, uploadRouter);
  app.use(`${appConfig.apiPrefix}/notifications`, notificationRouter);
  app.use(`${appConfig.apiPrefix}/ads`, adRouter);
  app.use(`${appConfig.apiPrefix}/playlists`, playlistRouter);
  app.use(`${appConfig.apiPrefix}/suggestions`, suggestionRouter);
  app.use(`${appConfig.apiPrefix}/currency`, currencyRouter);
  app.use(`${appConfig.apiPrefix}/allomusic`, alloMusicRouter);
  app.use(`${appConfig.apiPrefix}/platform`, platformRouter);

  void alloMusicService.ensureDefaultAlloMusicUser();
  void platformService.ensureDefaultGenres();

  app.post(`${appConfig.apiPrefix}/stats/visit`, async (_req: Request, res: Response) => {
    try {
      const result = await adminService.recordVisit();
      res.status(200).json(result);
    } catch {
      res.status(200).json({ totalVisitors: 0 });
    }
  });

  app.post(
    `${appConfig.apiPrefix}/stats/heartbeat`,
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const result = await adminService.recordHeartbeat(
          req.user!.userId,
          req.user!.role as any,
          req.body?.platform || 'web'
        );
        res.status(200).json(result);
      } catch {
        res.status(200).json({ ok: false });
      }
    }
  );

  return app;
};
