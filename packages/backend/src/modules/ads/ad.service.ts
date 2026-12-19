import { prisma } from '../../database/prisma.service';
import { appConfig } from '../../config/env';

export interface CreateAdCampaignDTO {
  imageUrl: string;
  targetUrl?: string;
  daysCount: number;
  startDate: string;
}

export class AdService {
  computeCampaignState(ad: any): string {
    if (ad.status === 'REJECTED') return 'Refusée';
    if (!ad.isPaid) return 'Paiement en attente';
    if (!ad.isApproved) return 'En attente de validation';

    const now = new Date();
    if (ad.startDate && new Date(ad.startDate) > now) return 'En attente';
    if (ad.endDate && new Date(ad.endDate) < now) return 'Terminée';
    if (ad.isActive) return 'En cours';
    return 'Terminée';
  }

  async createCampaign(userId: string, data: CreateAdCampaignDTO) {
    if (!data.imageUrl || !data.imageUrl.trim()) {
      throw new Error('Veuillez fournir une image publicitaire (JPEG ou PNG).');
    }
    const days = Math.max(1, Math.round(Number(data.daysCount) || 1));
    const start = data.startDate ? new Date(data.startDate) : new Date();
    if (Number.isNaN(start.getTime())) {
      throw new Error('Date de début invalide.');
    }
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
    const amountXOF = days * appConfig.pricing.adDailyFeeXOF;

    const ad = await prisma.adBanner.create({
      data: {
        ownerUserId: userId,
        imageUrl: data.imageUrl.trim(),
        targetUrl: data.targetUrl?.trim() || null,
        daysCount: days,
        amountXOF,
        startDate: start,
        endDate: end,
        isPaid: false,
        isApproved: false,
        isActive: false,
        status: 'PENDING_PAYMENT',
      },
    });

    return {
      ...ad,
      campaignState: this.computeCampaignState(ad),
    };
  }

  async getMyCampaigns(userId: string) {
    const ads = await prisma.adBanner.findMany({
      where: { ownerUserId: userId },
      orderBy: { createdAt: 'desc' },
    });

    return ads.map((ad) => ({
      ...ad,
      campaignState: this.computeCampaignState(ad),
    }));
  }

  async relaunchCampaign(
    userId: string,
    adId: string,
    data: { daysCount: number; startDate: string }
  ) {
    const original = await prisma.adBanner.findFirst({
      where: { id: adId, ownerUserId: userId },
    });
    if (!original) {
      throw new Error('Publicité introuvable.');
    }

    return this.createCampaign(userId, {
      imageUrl: original.imageUrl,
      targetUrl: original.targetUrl || undefined,
      daysCount: data.daysCount,
      startDate: data.startDate,
    });
  }

  async getActiveAd() {
    const now = new Date();
    const ad = await prisma.adBanner.findFirst({
      where: {
        isActive: true,
        isApproved: true,
        OR: [
          { startDate: null, endDate: null },
          {
            startDate: { lte: now },
            endDate: { gte: now },
          },
        ],
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (ad) {
      await prisma.adBanner
        .update({
          where: { id: ad.id },
          data: { viewCount: { increment: 1 } },
        })
        .catch(() => null);
    }

    return ad;
  }
}

export const adService = new AdService();
