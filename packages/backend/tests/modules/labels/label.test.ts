import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../../src/app';
import { prisma } from '../../../src/database/prisma.service';
import { authService } from '../../../src/modules/auth/auth.service';
import { UserRole } from '@prisma/client';

describe('Module Espace Label & Roster', () => {
  const app = createApp();
  const labelToken = authService.generateToken('label-user-01', UserRole.LABEL);
  const auditorToken = authService.generateToken('auditor-user-01', UserRole.AUDITOR);

  it('doit refuser l accès au dashboard label pour un auditeur', async () => {
    const res = await request(app)
      .get('/api/v1/labels/me')
      .set('Authorization', `Bearer ${auditorToken}`);

    expect(res.status).toBe(403);
  });

  it('doit retourner le profil, roster, sorties et stats du label connecté', async () => {
    vi.spyOn(prisma.labelProfile, 'findUnique').mockResolvedValue({
      id: 'label-01',
      userId: 'label-user-01',
      labelName: 'Destiny Prod',
      isSubscriptionActive: true,
      subscriptionExpiresAt: new Date(Date.now() + 86400000),
      withdrawableXOF: 80000,
      artistRelations: [
        {
          id: 'rel-1',
          artistSplitPct: 60,
          labelSplitPct: 40,
          artist: {
            id: 'art-1',
            stageName: 'Kayawoto',
            user: { email: 'kayawoto@cashplay.africa', fullName: 'Kayawoto' },
            tracks: [{ saleCount: 10, streamCount: 500, priceXOF: 500 }],
          },
        },
      ],
      releases: [
        {
          id: 'r-1',
          title: 'Burkina Faso N°1',
          type: 'SINGLE',
          artist: { stageName: 'Kayawoto' },
          tracks: [{ saleCount: 10, streamCount: 500 }],
        },
      ],
      payouts: [],
    } as any);

    const res = await request(app)
      .get('/api/v1/labels/me')
      .set('Authorization', `Bearer ${labelToken}`);

    expect(res.status).toBe(200);
    expect(res.body.profile.labelName).toBe('Destiny Prod');
    expect(res.body.stats.rosterCount).toBe(1);
    expect(res.body.stats.totalSales).toBe(10);
    expect(res.body.roster).toHaveLength(1);
  });
});
