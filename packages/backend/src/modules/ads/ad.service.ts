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
    if (ad.status === 'REFUNDED') return 'Remboursée';
    if (!ad.isPaid) return 'Paiement en attente';
    if (!ad.isApproved) return 'En attente de validation';

    const now = new Date();
    if (ad.startDate && new Date(ad.startDate) > now) return 'En attente';
    if (ad.endDate && new Date(ad.endDate) < now) return 'Terminée';
    if (ad.isActive) return 'En cours';
    return 'Terminée';
  }

  private async creditUserRefundBalance(userId: string | null | undefined, amountXOF: number) {
    if (!userId || amountXOF <= 0) return;
    const artist = await prisma.artistProfile.findUnique({ where: { userId } });
    if (artist) {
      await prisma.artistProfile.update({
        where: { id: artist.id },
        data: { withdrawableXOF: { increment: amountXOF } },
      });
      return;
    }
    const label = await prisma.labelProfile.findUnique({ where: { userId } });
    if (label) {
      await prisma.labelProfile.update({
        where: { id: label.id },
        data: { withdrawableXOF: { increment: amountXOF } },
      });
    }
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

  async replaceBannerImage(adId: string, imageUrl: string) {
    if (!imageUrl || !imageUrl.trim()) {
      throw new Error('URL ou image valide requise.');
    }
    return prisma.adBanner.update({
      where: { id: adId },
      data: { imageUrl: imageUrl.trim() },
    });
  }

  async refundAndRemoveBanner(adId: string) {
    const ad = await prisma.adBanner.findUnique({ where: { id: adId } });
    if (!ad) throw new Error('Publicité bannière introuvable');

    let refundXOF = 0;
    if (ad.isPaid && ad.amountXOF > ad.refundedXOF) {
      const remainingPaid = ad.amountXOF - ad.refundedXOF;
      if (!ad.isApproved || !ad.startDate || !ad.endDate) {
        refundXOF = remainingPaid;
      } else {
        const now = Date.now();
        const start = new Date(ad.startDate).getTime();
        const end = new Date(ad.endDate).getTime();
        if (now <= start) {
          refundXOF = remainingPaid;
        } else if (now < end && end > start) {
          const ratio = (end - now) / (end - start);
          refundXOF = Math.min(remainingPaid, Math.max(0, Math.round(ad.amountXOF * ratio)));
        }
      }
    }

    if (refundXOF > 0 && ad.ownerUserId) {
      await this.creditUserRefundBalance(ad.ownerUserId, refundXOF);
      await prisma.notification
        .create({
          data: {
            userId: ad.ownerUserId,
            title: 'Remboursement publicité bannière',
            message: `Votre publicité bannière a été supprimée/arrêtée. ${refundXOF.toLocaleString('fr-FR')} F CFA ont été remboursés sur votre solde retirable.`,
            type: 'AD_STATUS',
          },
        })
        .catch(() => null);
    }

    await prisma.adBanner.update({
      where: { id: adId },
      data: {
        isActive: false,
        isApproved: false,
        status: 'REFUNDED',
        refundedXOF: { increment: refundXOF },
      },
    });

    return { refundedXOF: refundXOF };
  }

  // ==================== PUB AUDIO (5 000 F CFA / semaine) ====================

  async createAudioAdForTrack(userId: string, trackId: string, weeksCount: number = 1) {
    const track = await prisma.track.findUnique({
      where: { id: trackId },
      include: {
        release: { select: { status: true, genre: true, labelId: true } },
        artist: { select: { userId: true } },
      },
    });
    if (!track) throw new Error('Morceau introuvable.');
    if (track.release?.status !== 'APPROVED') {
      throw new Error(
        'Vous ne pouvez soumettre à la publicité audio que des chansons déjà distribuées et validées sur la plateforme.'
      );
    }

    // Vérifier propriété artiste ou label
    const isArtistOwner = track.artist?.userId === userId;
    let isLabelOwner = false;
    if (track.release?.labelId) {
      const label = await prisma.labelProfile.findUnique({ where: { userId } });
      isLabelOwner = label?.id === track.release.labelId;
    }
    if (!isArtistOwner && !isLabelOwner) {
      throw new Error('Ce morceau ne fait pas partie de votre catalogue.');
    }

    const weeks = Math.max(1, Math.round(Number(weeksCount) || 1));
    const amountXOF = weeks * 5000;

    return prisma.audioAd.create({
      data: {
        ownerUserId: userId,
        trackId: track.id,
        title: track.title,
        genre: track.release?.genre || null,
        audioUrl: track.audioPreviewUrl,
        isAdminSpot: false,
        weeksCount: weeks,
        amountXOF,
        isPaid: false,
        isActive: false,
        status: 'PENDING_PAYMENT',
      },
    });
  }

  async getMyAudioAds(userId: string) {
    return prisma.audioAd.findMany({
      where: { ownerUserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAdminAudioSpot(title: string, audioUrl: string, genre?: string) {
    if (!title?.trim() || !audioUrl?.trim()) {
      throw new Error('Titre et fichier audio 30s (MP3/WAV) requis.');
    }
    return prisma.audioAd.create({
      data: {
        title: title.trim(),
        audioUrl: audioUrl.trim(),
        genre: genre?.trim() || null,
        isAdminSpot: true,
        isPaid: true,
        isActive: true,
        status: 'ACTIVE',
        startDate: new Date(),
      },
    });
  }

  async getAllAudioAdsAdmin() {
    return prisma.audioAd.findMany({
      include: {
        ownerUser: { select: { fullName: true, email: true, role: true } },
        track: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async suspendOrDeleteAudioAd(audioAdId: string, action: 'SUSPEND' | 'DELETE') {
    const ad = await prisma.audioAd.findUnique({ where: { id: audioAdId } });
    if (!ad) throw new Error('Publicité audio introuvable.');

    let refundXOF = 0;
    if (!ad.isAdminSpot && ad.isPaid && ad.amountXOF > ad.refundedXOF && ad.endDate) {
      const remainingPaid = ad.amountXOF - ad.refundedXOF;
      const now = Date.now();
      const end = new Date(ad.endDate).getTime();
      if (end > now) {
        const remainingHours = (end - now) / (1000 * 60 * 60);
        const prorated = Math.round(remainingHours * (5000 / 168)); // ~29,76 F/heure
        refundXOF = Math.min(remainingPaid, Math.max(0, prorated));
      }
    }

    if (refundXOF > 0 && ad.ownerUserId) {
      await this.creditUserRefundBalance(ad.ownerUserId, refundXOF);
      await prisma.notification
        .create({
          data: {
            userId: ad.ownerUserId,
            title: 'Remboursement publicité audio',
            message: `Votre publicité audio « ${ad.title} » a été arrêtée. ${refundXOF.toLocaleString('fr-FR')} F CFA ont été crédités sur votre solde retirable.`,
            type: 'AD_STATUS',
          },
        })
        .catch(() => null);
    }

    if (action === 'DELETE') {
      await prisma.audioAd.update({
        where: { id: audioAdId },
        data: {
          isActive: false,
          status: 'REFUNDED',
          refundedXOF: { increment: refundXOF },
        },
      });
    } else {
      await prisma.audioAd.update({
        where: { id: audioAdId },
        data: {
          isActive: false,
          status: 'SUSPENDED',
          refundedXOF: { increment: refundXOF },
        },
      });
    }

    return { refundedXOF: refundXOF };
  }

  /**
   * Sélection aléatoire de la pub audio de 30s :
   * 60% spot publicitaire spécial admin / 40% extrait du même genre musical (dont pubs artistes/labels)
   */
  async getNextAudioAd(genre?: string) {
    const now = new Date();
    const [adminSpots, paidTrackAds] = await Promise.all([
      prisma.audioAd
        .findMany({
          where: { isAdminSpot: true, isActive: true, status: 'ACTIVE' },
        })
        .catch(() => []),
      prisma.audioAd
        .findMany({
          where: {
            isAdminSpot: false,
            isPaid: true,
            isActive: true,
            status: 'ACTIVE',
            OR: [{ endDate: null }, { endDate: { gte: now } }],
          },
          include: { track: { include: { artist: { select: { stageName: true } } } } },
        })
        .catch(() => []),
    ]);

    const pickRandom = <T,>(arr: T[]): T | null =>
      arr.length > 0 ? arr[Math.floor(Math.random() * arr.length)] : null;

    const preferAdminSpot = Math.random() < 0.6;

    if (preferAdminSpot && adminSpots.length > 0) {
      const spot = pickRandom(adminSpots)!;
      await prisma.audioAd
        .update({ where: { id: spot.id }, data: { listenCount: { increment: 1 } } })
        .catch(() => null);
      return {
        audioAdId: spot.id,
        title: spot.title,
        artistName: 'Sponsor CashPlay',
        audioUrl: spot.audioUrl,
        isAdminSpot: true,
      };
    }

    // 40% (ou fallback si aucun spot admin) : chanson du même genre (en priorité les pubs payées)
    const matchingPaid = genre
      ? paidTrackAds.filter((a) => (a.genre || '').toLowerCase() === genre.toLowerCase())
      : paidTrackAds;
    const paidPick = pickRandom(matchingPaid.length > 0 ? matchingPaid : paidTrackAds);
    if (paidPick) {
      await prisma.audioAd
        .update({ where: { id: paidPick.id }, data: { listenCount: { increment: 1 } } })
        .catch(() => null);
      return {
        audioAdId: paidPick.id,
        title: paidPick.title,
        artistName: paidPick.track?.artist?.stageName || 'Artiste CashPlay',
        audioUrl: paidPick.audioUrl,
        isAdminSpot: false,
      };
    }

    // Fallback: extrait aléatoire d'une œuvre approuvée dans le même genre
    const candidateTracks = await prisma.track
      .findMany({
        where: {
          release: {
            status: 'APPROVED',
            ...(genre ? { genre: { equals: genre, mode: 'insensitive' } } : {}),
          },
        },
        take: 20,
        include: { artist: { select: { stageName: true } } },
      })
      .catch(() => []);

    const trackPick = pickRandom(candidateTracks);
    if (trackPick) {
      return {
        audioAdId: null,
        title: `Découverte : ${trackPick.title}`,
        artistName: trackPick.artist?.stageName || 'Artiste CashPlay',
        audioUrl: trackPick.audioPreviewUrl,
        isAdminSpot: false,
      };
    }

    if (adminSpots.length > 0) {
      const spot = pickRandom(adminSpots)!;
      await prisma.audioAd
        .update({ where: { id: spot.id }, data: { listenCount: { increment: 1 } } })
        .catch(() => null);
      return {
        audioAdId: spot.id,
        title: spot.title,
        artistName: 'Sponsor CashPlay',
        audioUrl: spot.audioUrl,
        isAdminSpot: true,
      };
    }

    return null;
  }
}

export const adService = new AdService();
