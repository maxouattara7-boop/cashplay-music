import { prisma } from '../../database/prisma.service';
import { appConfig } from '../../config/env';
import { ReleaseType, UserRole, ReleaseStatus, DspDeliveryStatus } from '@prisma/client';

export interface CreateReleaseDTO {
  title: string;
  type: ReleaseType;
  genre: string;
  coverUrl: string;
  description?: string;
  artistId?: string;
  isGlobalDistribution?: boolean;
  isPreOrder?: boolean;
  preOrderStartDate?: string | Date;
  officialReleaseDate?: string | Date;
}

export class ReleaseService {
  /**
   * Calcul du tarif de distribution officiel
   * Artiste — Single : 2 000 FCFA | EP : 5 000 FCFA | Album : 7 000 FCFA (+150% si distribution intégrale +150 plateformes)
   * Label — Publication CashPlay gratuite | Distribution globale : 5 000 FCFA (Single) / 10 000 FCFA (EP ou Album)
   */
  calculateDistributionFee(type: ReleaseType, isGlobal: boolean, role?: UserRole): number {
    if (role === UserRole.LABEL) {
      if (!isGlobal) return 0;
      return type === ReleaseType.SINGLE ? 5000 : 10000;
    }

    let baseFee = appConfig.pricing.single;
    if (type === ReleaseType.EP) {
      baseFee = appConfig.pricing.ep;
    } else if (type === ReleaseType.ALBUM) {
      baseFee = appConfig.pricing.album;
    }

    if (isGlobal) {
      const surplus = Math.round(baseFee * 1.5);
      return baseFee + surplus;
    }

    return baseFee;
  }

  async createRelease(userId: string, role: UserRole, data: CreateReleaseDTO) {
    let artistId: string | undefined;
    let labelId: string | undefined;

    if (role === UserRole.ARTIST) {
      const artist = await prisma.artistProfile.findUnique({
        where: { userId },
      });
      if (!artist) throw new Error('Profil artiste introuvable');
      artistId = artist.id;
    } else if (role === UserRole.LABEL) {
      const label = await prisma.labelProfile.findUnique({
        where: { userId },
      });
      if (!label) throw new Error('Profil label introuvable');
      if (
        !label.isSubscriptionActive ||
        (label.subscriptionExpiresAt && label.subscriptionExpiresAt < new Date())
      ) {
        throw new Error(
          'Abonnement annuel Label requis ou expiré. Renouvelez votre abonnement pour publier un projet.'
        );
      }
      labelId = label.id;
      if (data.artistId) {
        artistId = data.artistId;
      }
    }

    const fee = this.calculateDistributionFee(data.type, Boolean(data.isGlobalDistribution), role);

    const release = await prisma.release.create({
      data: {
        title: data.title,
        type: data.type,
        genre: data.genre,
        coverUrl: data.coverUrl,
        description: data.description,
        isGlobalDistribution: Boolean(data.isGlobalDistribution),
        isPreOrder: Boolean(data.isPreOrder),
        preOrderStartDate: data.preOrderStartDate ? new Date(data.preOrderStartDate) : null,
        officialReleaseDate: data.officialReleaseDate ? new Date(data.officialReleaseDate) : null,
        distributionFeeXOF: fee,
        isDistributionPaid: false,
        status: ReleaseStatus.PENDING_REVIEW,
        dspStatus: data.isGlobalDistribution
          ? DspDeliveryStatus.PENDING_DELIVERY
          : DspDeliveryStatus.NOT_APPLICABLE,
        artistId,
        labelId,
      },
    });

    return release;
  }

  async getPublicReleases(query?: { preOrder?: boolean; search?: string }) {
    const where: any = {
      status: ReleaseStatus.APPROVED,
    };
    if (query?.preOrder !== undefined) {
      where.isPreOrder = query.preOrder;
    }
    if (query?.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { artist: { stageName: { contains: query.search, mode: 'insensitive' } } },
        { label: { labelName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    return prisma.release.findMany({
      where,
      include: {
        artist: { select: { stageName: true, photoProUrl: true } },
        label: { select: { labelName: true } },
        tracks: { orderBy: { trackNumber: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getReleaseById(id: string) {
    const release = await prisma.release.findUnique({
      where: { id },
      include: {
        artist: true,
        label: true,
        tracks: true,
      },
    });
    if (!release) throw new Error('Sortie introuvable');
    return release;
  }
}

export const releaseService = new ReleaseService();
