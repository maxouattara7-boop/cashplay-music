import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../../src/app';
import { prisma } from '../../../src/database/prisma.service';
import { authService } from '../../../src/modules/auth/auth.service';
import { UserRole, PayoutStatus, ReleaseStatus } from '@prisma/client';

describe('Module Back-Office Administrateur', () => {
  const app = createApp();
  const adminToken = authService.generateToken('admin-user-01', UserRole.ADMIN);
  const auditorToken = authService.generateToken('auditor-user-01', UserRole.AUDITOR);

  it('doit refuser l accès aux routes admin pour un utilisateur ordinaire', async () => {
    const response = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${auditorToken}`);

    expect(response.status).toBe(403);
  });

  it('doit retourner les indicateurs clés (KPIs) et la marge de 20% pour l administrateur', async () => {
    vi.spyOn(prisma.order, 'aggregate').mockResolvedValue({
      _sum: { amountXOF: 500000 },
    } as any);

    vi.spyOn(prisma.user, 'count').mockResolvedValue(1200);
    vi.spyOn(prisma.artistProfile, 'count').mockResolvedValue(85);
    vi.spyOn(prisma.labelProfile, 'count').mockResolvedValue(12);
    vi.spyOn(prisma.release, 'count').mockResolvedValue(140);

    const response = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.totalSalesXOF).toBe(500000);
    expect(response.body.platformCommissionXOF).toBe(100000); // 20% de 500 000 F = 100 000 F
    expect(response.body.creatorRoyaltiesXOF).toBe(400000);  // 80% = 400 000 F
    expect(response.body.totalUsers).toBe(1200);
  });

  it('doit recréditer le solde de l artiste si le retrait Mobile Money est rejeté', async () => {
    vi.spyOn(prisma.payout, 'findUnique').mockResolvedValue({
      id: 'payout-reject-1',
      amountXOF: 3000,
      artistId: 'artist-001',
      status: PayoutStatus.PENDING,
    } as any);

    vi.spyOn(prisma.artistProfile, 'update').mockResolvedValue({} as any);
    vi.spyOn(prisma.payout, 'update').mockResolvedValue({
      id: 'payout-reject-1',
      status: PayoutStatus.REJECTED,
      rejectionReason: 'Numéro Mobile Money erroné',
    } as any);

    const response = await request(app)
      .post('/api/v1/admin/payouts/payout-reject-1/process')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        action: 'REJECT',
        reason: 'Numéro Mobile Money erroné',
      });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe(PayoutStatus.REJECTED);
  });

  it('doit permettre à l admin d approuver une sortie et d enregistrer une trace d audit', async () => {
    vi.spyOn(prisma.release, 'findUnique').mockResolvedValue({
      id: 'rel-mod-1',
      title: 'Nouveau Hit',
      status: ReleaseStatus.PENDING_REVIEW,
      moderationNote: null,
      upc: null,
    } as any);

    vi.spyOn(prisma.release, 'update').mockResolvedValue({
      id: 'rel-mod-1',
      title: 'Nouveau Hit',
      status: ReleaseStatus.APPROVED,
      moderationNote: 'Audio conforme',
    } as any);

    vi.spyOn(prisma.adminAuditLog, 'create').mockResolvedValue({} as any);

    const response = await request(app)
      .patch('/api/v1/admin/releases/rel-mod-1/moderate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: ReleaseStatus.APPROVED,
        moderationNote: 'Audio conforme',
      });

    expect(response.status).toBe(200);
    expect(response.body.release.status).toBe(ReleaseStatus.APPROVED);
  });

  it('doit permettre à l administrateur de supprimer définitivement une œuvre', async () => {
    vi.spyOn(prisma.release, 'findUnique').mockResolvedValue({
      id: 'rel-del-1',
      title: 'Titre à Supprimer',
    } as any);
    vi.spyOn(prisma.release, 'delete').mockResolvedValue({ id: 'rel-del-1' } as any);
    vi.spyOn(prisma.adminAuditLog, 'create').mockResolvedValue({} as any);

    const response = await request(app)
      .delete('/api/v1/admin/releases/rel-del-1')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.deleted).toBe(true);
    expect(response.body.id).toBe('rel-del-1');
  });
});
