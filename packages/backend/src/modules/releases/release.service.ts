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
  priceXOF?: number;
  tracksCount?: number;
  isGlobalDistribution?: boolean;
  isAlloMusicDistribution?: boolean;
  isPreOrder?: boolean;
  preOrderStartDate?: string | Date;
  officialReleaseDate?: string | Date;
}

export class ReleaseService {
  /**
   * Calcul du tarif de distribution officiel
   * Distribution intégrale (+150 plateformes) : Single +5 000 FCFA | EP +10 000 FCFA | Album +15 000 FCFA
   * Artiste — Base CashPlay : 2 000 / 5 000 / 7 000 FCFA (+ supplément si distribution intégrale => 7 000 / 15 000 / 22 000 FCFA)
   * Label — Base CashPlay gratuite | Supplément distribution intégrale : 5 000 / 10 000 / 15 000 FCFA
   */
  calculateDistributionFee(type: ReleaseType, isGlobal: boolean, role?: UserRole): number {
    const globalSurplus =
      type === ReleaseType.ALBUM ? 15000 : type === ReleaseType.EP ? 10000 : 5000;

    if (role === UserRole.LABEL) {
      return isGlobal ? globalSurplus : 0;
    }

    let baseFee = appConfig.pricing.single;
    if (type === ReleaseType.EP) {
      baseFee = appConfig.pricing.ep;
    } else if (type === ReleaseType.ALBUM) {
      baseFee = appConfig.pricing.album;
    }

    return isGlobal ? baseFee + globalSurplus : baseFee;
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

    let alloMusicFeeXOF = 0;
    const isAlloMusic = Boolean(data.isAlloMusicDistribution);
    if (isAlloMusic) {
      if (prisma.alloMusicAccount) {
        const account = await prisma.alloMusicAccount
          .findUnique({ where: { id: 'default' } })
          .catch(() => null);
        if (account?.isServiceSuspended) {
          throw new Error('Le service Distribution Allo Music Burkina est actuellement suspendu.');
        }
      }
      let isArtistVerified = false;
      if (artistId) {
        const art = await prisma.artistProfile.findUnique({
          where: { id: artistId },
          select: { isVerifiedArtist: true },
        });
        isArtistVerified = Boolean(art?.isVerifiedArtist);
      }
      if (!isArtistVerified) {
        throw new Error(
          'Vérification de l’artiste requise (carte BBDA/BURIDA validée) pour souscrire à Allo Music Burkina.'
        );
      }
      const tracksCount =
        data.type === ReleaseType.SINGLE ? 1 : Math.max(1, Math.round(Number(data.tracksCount) || 1));
      alloMusicFeeXOF = tracksCount * 10000;
    }

    const totalFee = fee + alloMusicFeeXOF;
    const globalPriceXOF = data.priceXOF ? Math.max(100, Math.round(Number(data.priceXOF))) : 0;

    const release = await prisma.release.create({
      data: {
        title: data.title,
        type: data.type,
        genre: data.genre,
        coverUrl: data.coverUrl,
        description: data.description,
        priceXOF: globalPriceXOF,
        isGlobalDistribution: Boolean(data.isGlobalDistribution),
        isAlloMusicDistribution: isAlloMusic,
        alloMusicFeeXOF,
        isPreOrder: Boolean(data.isPreOrder),
        preOrderStartDate: data.preOrderStartDate ? new Date(data.preOrderStartDate) : null,
        officialReleaseDate: data.officialReleaseDate ? new Date(data.officialReleaseDate) : null,
        distributionFeeXOF: totalFee,
        isDistributionPaid: totalFee === 0,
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
