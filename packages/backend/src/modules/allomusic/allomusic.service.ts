import bcrypt from 'bcryptjs';
import { prisma } from '../../database/prisma.service';
import { appConfig } from '../../config/env';
import { PayoutStatus, UserRole } from '@prisma/client';

export class AlloMusicService {
  async ensureAccount(): Promise<any> {
    if (!prisma.alloMusicAccount) return null;
    return prisma.alloMusicAccount.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
    });
  }

  async ensureDefaultAlloMusicUser(): Promise<void> {
    try {
      await this.ensureAccount();
      const email = 'allomusic@cashplay.africa';
      const existing = await prisma.user.findUnique({ where: { email } });
      if (!existing) {
        const passwordHash = await bcrypt.hash('AlloMusic@2026!', 10);
        await prisma.user.create({
          data: {
            email,
            passwordHash,
            fullName: 'Gestion Allo Music Burkina',
            role: UserRole.ALLOMUSIC,
            isVerified: true,
          },
        });
      }
    } catch {
      // Ignore during tests without DB
    }
  }

  async getServiceStatus() {
    const account = await this.ensureAccount().catch(() => null);
    return {
      isServiceSuspended: Boolean(account?.isServiceSuspended),
      isAccountSuspended: Boolean(account?.isAccountSuspended),
    };
  }

  async createRequestForPaidRelease(releaseId: string) {
    if (!prisma.alloMusicRequest) return null;
    const release = await prisma.release.findUnique({
      where: { id: releaseId },
      include: {
        artist: { select: { id: true, userId: true } },
        label: { select: { id: true, userId: true } },
        tracks: { select: { id: true } },
      },
    });
    if (!release || !release.isAlloMusicDistribution || release.alloMusicFeeXOF <= 0) {
      return null;
    }

    const existing = await prisma.alloMusicRequest.findFirst({
      where: { releaseId: release.id },
    });
    if (existing) return existing;

    const submitterUserId = release.label?.userId || release.artist?.userId;
    if (!submitterUserId) return null;

    const tracksCount = Math.max(1, release.tracks?.length || 1);
    const totalFeeXOF = release.alloMusicFeeXOF;
    const platformShareXOF = Math.floor(
      (totalFeeXOF * appConfig.commission.platformPercent) / 100
    );
    const alloMusicShareXOF = totalFeeXOF - platformShareXOF;

    await this.ensureAccount();
    const request = await prisma.alloMusicRequest.create({
      data: {
        releaseId: release.id,
        artistId: release.artistId,
        submitterUserId,
        tracksCount,
        totalFeeXOF,
        platformShareXOF,
        alloMusicShareXOF,
        status: 'PENDING',
      },
    });

    await prisma.alloMusicAccount.update({
      where: { id: 'default' },
      data: {
        withdrawableXOF: { increment: alloMusicShareXOF },
        totalEarnedXOF: { increment: alloMusicShareXOF },
      },
    });

    return request;
  }

  async getDashboard() {
    const account = await this.ensureAccount();
    if (account?.isAccountSuspended) {
      throw new Error('Le compte de gestion Allo Music est actuellement suspendu par l’administration.');
    }

    const [requests, payouts] = await Promise.all([
      prisma.alloMusicRequest.findMany({
        include: {
          release: {
            include: {
              artist: {
                include: {
                  user: { select: { fullName: true, email: true, phone: true } },
                },
              },
              label: {
                include: {
                  user: { select: { fullName: true, email: true, phone: true } },
                },
              },
              tracks: {
                orderBy: { trackNumber: 'asc' },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.alloMusicPayout.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const sumReqs = (list: typeof requests) => ({
      count: list.length,
      earnedXOF: list.reduce((s, r) => s + r.alloMusicShareXOF, 0),
    });

    const weekly = sumReqs(requests.filter((r) => r.createdAt >= weekAgo));
    const lastMonth = sumReqs(
      requests.filter((r) => r.createdAt >= prevMonthStart && r.createdAt < monthStart)
    );
    const yearly = sumReqs(requests.filter((r) => r.createdAt >= yearStart));

    const pendingPayoutsXOF = payouts
      .filter((p) => p.status === PayoutStatus.PENDING)
      .reduce((s, p) => s + p.amountXOF, 0);

    return {
      account,
      stats: {
        totalRequests: requests.length,
        pendingRequests: requests.filter((r) => r.status === 'PENDING').length,
        validatedRequests: requests.filter((r) => r.status === 'VALIDATED').length,
        withdrawableXOF: account?.withdrawableXOF || 0,
        totalEarnedXOF: account?.totalEarnedXOF || 0,
        totalWithdrawnXOF: account?.totalWithdrawnXOF || 0,
        pendingPayoutsXOF,
        weeklyRequests: weekly.count,
        weeklyEarnedXOF: weekly.earnedXOF,
        lastMonthRequests: lastMonth.count,
        lastMonthEarnedXOF: lastMonth.earnedXOF,
        yearlyRequests: yearly.count,
        yearlyEarnedXOF: yearly.earnedXOF,
      },
      requests: requests.map((r) => {
        const artist = r.release?.artist;
        const submitterUser = artist?.user || r.release?.label?.user;
        const fullName = submitterUser?.fullName || '';
        const parts = fullName.trim().split(/\s+/);
        return {
          id: r.id,
          releaseId: r.releaseId,
          releaseTitle: r.release?.title,
          releaseType: r.release?.type,
          coverUrl: r.release?.coverUrl,
          genre: r.release?.genre,
          tracksCount: r.tracksCount,
          totalFeeXOF: r.totalFeeXOF,
          alloMusicShareXOF: r.alloMusicShareXOF,
          status: r.status,
          validationMessage: r.validationMessage,
          validatedAt: r.validatedAt,
          createdAt: r.createdAt,
          artistMeta: {
            firstName: parts[0] || fullName,
            lastName: parts.slice(1).join(' ') || '',
            fullName,
            stageName: artist?.stageName || r.release?.label?.labelName || 'Artiste',
            email: submitterUser?.email || null,
            phone: submitterUser?.phone || null,
            cardPhotoUrl: artist?.cardPhotoUrl || null,
          },
          tracks: (r.release?.tracks || []).map((t) => ({
            id: t.id,
            title: t.title,
            trackNumber: t.trackNumber,
            durationSeconds: t.durationSeconds,
            audioMasterUrl: t.audioMasterUrl,
            audioPreviewUrl: t.audioPreviewUrl,
          })),
        };
      }),
      payouts,
    };
  }

  async validateRequest(requestId: string, message: string) {
    const cleanMsg = (message || '').trim();
    if (!cleanMsg) {
      throw new Error('Un message de validation (max 160 caractères) est requis.');
    }
    if (cleanMsg.length > 160) {
      throw new Error('Le message de validation ne doit pas dépasser 160 caractères.');
    }

    const req = await prisma.alloMusicRequest.findUnique({
      where: { id: requestId },
      include: { release: { select: { title: true, labelId: true } } },
    });
    if (!req) throw new Error('Requête Allo Music introuvable');

    const updated = await prisma.alloMusicRequest.update({
      where: { id: requestId },
      data: {
        status: 'VALIDATED',
        validationMessage: cleanMsg,
        validatedAt: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: req.submitterUserId,
        title: `Allo Music validé — ${req.release?.title || 'Votre œuvre'}`,
        message: cleanMsg,
        type: 'ALLOMUSIC_VALIDATED',
        linkUrl: req.release?.labelId ? '/dashboard/label' : '/dashboard/artist',
      },
    });

    return updated;
  }

  async requestPayout(amountXOF: number, phoneNumber: string, paymentMethod: string) {
    const account = await this.ensureAccount();
    if (account?.isAccountSuspended) {
      throw new Error('Compte Allo Music suspendu.');
    }
    const amt = Math.round(Number(amountXOF));
    if (Number.isNaN(amt) || amt < appConfig.minPayoutAmount) {
      throw new Error(
        `Le seuil minimal de retrait est de ${appConfig.minPayoutAmount} F CFA.`
      );
    }
    if ((account?.withdrawableXOF || 0) < amt) {
      throw new Error('Solde Allo Music insuffisant.');
    }
    if (!phoneNumber || !phoneNumber.trim()) {
      throw new Error('Numéro Mobile Money requis.');
    }

    await prisma.alloMusicAccount.update({
      where: { id: 'default' },
      data: { withdrawableXOF: { decrement: amt } },
    });

    return prisma.alloMusicPayout.create({
      data: {
        amountXOF: amt,
        phoneNumber: phoneNumber.trim(),
        paymentMethod: paymentMethod || 'ORANGE_MONEY',
        status: PayoutStatus.PENDING,
      },
    });
  }

  async getAdminOverview() {
    const data = await this.getDashboardUnrestricted();
    return data;
  }

  private async getDashboardUnrestricted() {
    const account = await this.ensureAccount();
    const [requests, payouts] = await Promise.all([
      prisma.alloMusicRequest.findMany({
        include: {
          release: {
            select: {
              title: true,
              type: true,
              artist: { select: { stageName: true } },
              label: { select: { labelName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.alloMusicPayout.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);
    return {
      account,
      stats: {
        totalRequests: requests.length,
        pendingRequests: requests.filter((r) => r.status === 'PENDING').length,
        validatedRequests: requests.filter((r) => r.status === 'VALIDATED').length,
        totalGrossXOF: requests.reduce((s, r) => s + r.totalFeeXOF, 0),
        platformShareXOF: requests.reduce((s, r) => s + r.platformShareXOF, 0),
        withdrawableXOF: account?.withdrawableXOF || 0,
        totalEarnedXOF: account?.totalEarnedXOF || 0,
        totalWithdrawnXOF: account?.totalWithdrawnXOF || 0,
      },
      requests: requests.map((r) => ({
        id: r.id,
        releaseId: r.releaseId,
        releaseTitle: r.release?.title,
        releaseType: r.release?.type,
        artistName: r.release?.artist?.stageName || r.release?.label?.labelName || 'Artiste',
        tracksCount: r.tracksCount,
        totalFeeXOF: r.totalFeeXOF,
        platformShareXOF: r.platformShareXOF,
        alloMusicShareXOF: r.alloMusicShareXOF,
        status: r.status,
        validationMessage: r.validationMessage,
        createdAt: r.createdAt,
      })),
      payouts,
    };
  }

  async toggleServiceSuspend(suspended: boolean) {
    await this.ensureAccount();
    return prisma.alloMusicAccount.update({
      where: { id: 'default' },
      data: { isServiceSuspended: suspended },
    });
  }

  async toggleAccountSuspend(suspended: boolean) {
    await this.ensureAccount();
    const updated = await prisma.alloMusicAccount.update({
      where: { id: 'default' },
      data: { isAccountSuspended: suspended },
    });
    await prisma.user.updateMany({
      where: { role: UserRole.ALLOMUSIC },
      data: { isSuspended: suspended },
    });
    return updated;
  }

  async processPayout(payoutId: string, status: 'PAID' | 'REJECTED', rejectionReason?: string) {
    const payout = await prisma.alloMusicPayout.findUnique({ where: { id: payoutId } });
    if (!payout) throw new Error('Demande de retrait introuvable');
    if (payout.status !== PayoutStatus.PENDING) {
      throw new Error('Cette demande a déjà été traitée');
    }

    const updated = await prisma.alloMusicPayout.update({
      where: { id: payoutId },
      data: {
        status: status === 'PAID' ? PayoutStatus.PAID : PayoutStatus.REJECTED,
        processedAt: new Date(),
        rejectionReason: status === 'REJECTED' ? rejectionReason : null,
      },
    });

    if (status === 'PAID') {
      await prisma.alloMusicAccount.update({
        where: { id: 'default' },
        data: { totalWithdrawnXOF: { increment: payout.amountXOF } },
      });
    } else {
      await prisma.alloMusicAccount.update({
        where: { id: 'default' },
        data: { withdrawableXOF: { increment: payout.amountXOF } },
      });
    }

    return updated;
  }
}

export const alloMusicService = new AlloMusicService();
