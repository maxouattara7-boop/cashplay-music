import { Router, Request, Response } from 'express';
import { prisma } from '../../database/prisma.service';
import { requireAuth, requireRole } from '../auth/auth.middleware';
import { UserRole } from '@prisma/client';

export const currencyRouter = Router();

const BASE_XOF_PER_EUR = 655.957;

currencyRouter.get('/', async (_req: Request, res: Response) => {
  try {
    let config = await prisma.platformCurrencyConfig
      .findUnique({ where: { id: 'default' } })
      .catch(() => null);
    if (!config) {
      config = {
        id: 'default',
        code: 'XOF',
        symbol: 'F CFA',
        ratePerEuro: BASE_XOF_PER_EUR,
        updatedAt: new Date(),
      };
    }
    res.status(200).json({
      ...config,
      baseRateXofPerEuro: BASE_XOF_PER_EUR,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

currencyRouter.put(
  '/',
  requireAuth,
  requireRole(UserRole.ADMIN),
  async (req: Request, res: Response) => {
    try {
      const code = String(req.body?.code || 'XOF').trim().toUpperCase();
      const symbol = String(req.body?.symbol || 'F CFA').trim();
      const ratePerEuro = Number(req.body?.ratePerEuro);

      if (!code || !symbol || !Number.isFinite(ratePerEuro) || ratePerEuro <= 0) {
        res.status(400).json({ error: 'Code devise, symbole et taux Euro valides requis.' });
        return;
      }

      const config = await prisma.platformCurrencyConfig.upsert({
        where: { id: 'default' },
        update: { code, symbol, ratePerEuro },
        create: { id: 'default', code, symbol, ratePerEuro },
      });

      res.status(200).json({
        ...config,
        baseRateXofPerEuro: BASE_XOF_PER_EUR,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);
