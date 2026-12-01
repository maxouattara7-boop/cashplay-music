import { prisma } from '../../database/prisma.service';
import { UserRole } from '@prisma/client';

export interface AddRosterArtistDTO {
  stageName: string;
  email?: string;
  artistSplitPct: number;
}

export class LabelService {
  /**
   * Données consolidées de l'espace Label (roster, sorties, revenus)
   */
  async getLabelDashboard(userId: string) {
    const label = await prisma.labelProfile.findUnique({
      where: { userId },
      include: {
        artistRelations: {
          include: {
            artist: {
              include: {
                user: { select: { email: true, fullName: true } },
                tracks: { select: { saleCount: true, streamCount: true, priceXOF: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        releases: {
          include: {
            artist: { select: { stageName: true } },
            tracks: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        payouts: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!label) {
      throw new Error('Profil label introuvable');
    }

    const totalTracks = label.releases.reduce((acc, r) => acc + r.tracks.length, 0);
    const totalSales = label.releases.reduce(
      (acc, r) => acc + r.tracks.reduce((tAcc, t) => tAcc + t.saleCount, 0),
      0
    );
    const totalStreams = label.releases.reduce(
      (acc, r) => acc + r.tracks.reduce((tAcc, t) => tAcc + t.streamCount, 0),
      0
    );

    return {
      profile: {
        id: label.id,
        labelName: label.labelName,
        isSubscriptionActive: label.isSubscriptionActive,
        subscriptionExpiresAt: label.subscriptionExpiresAt,
        withdrawableXOF: label.withdrawableXOF,
      },
      stats: {
        rosterCount: label.artistRelations.length,
        releasesCount: label.releases.length,
        totalTracks,
        totalSales,
        totalStreams,
        withdrawableXOF: label.withdrawableXOF,
      },
      roster: label.artistRelations,
      releases: label.releases,
      payouts: label.payouts,
    };
  }

  /**
   * Rattacher ou créer un artiste dans le roster du label avec split de revenus
   */
  async addArtistToRoster(userId: string, data: AddRosterArtistDTO) {
    const label = await prisma.labelProfile.findUnique({ where: { userId } });
    if (!label) throw new Error('Profil label introuvable');

    const artistSplit = Math.round(Number(data.artistSplitPct));
    if (Number.isNaN(artistSplit) || artistSplit < 0 || artistSplit > 100) {
      throw new Error('Le pourcentage artiste doit être compris entre 0 et 100');
    }
    const labelSplit = 100 - artistSplit;

    let artistProfile = data.email
      ? await prisma.artistProfile.findFirst({
          where: { user: { email: data.email } },
        })
      : null;

    if (!artistProfile) {
      const normalizedSlug = data.stageName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const syntheticEmail =
        data.email?.trim() || `${normalizedSlug || 'artist'}-${Date.now()}@roster.cashplay.africa`;

      const existingUser = await prisma.user.findUnique({ where: { email: syntheticEmail } });
      const targetUser =
        existingUser ||
        (await prisma.user.create({
          data: {
            email: syntheticEmail,
            fullName: data.stageName,
            role: UserRole.ARTIST,
          },
        }));

      artistProfile =
        (await prisma.artistProfile.findUnique({ where: { userId: targetUser.id } })) ||
        (await prisma.artistProfile.create({
          data: {
            userId: targetUser.id,
            stageName: data.stageName,
            isClaimed: false,
          },
        }));
    }

    const relation = await prisma.labelArtistRelation.upsert({
      where: {
        labelId_artistId: {
          labelId: label.id,
          artistId: artistProfile.id,
        },
      },
      update: {
        artistSplitPct: artistSplit,
        labelSplitPct: labelSplit,
      },
      create: {
        labelId: label.id,
        artistId: artistProfile.id,
        artistSplitPct: artistSplit,
        labelSplitPct: labelSplit,
      },
      include: {
        artist: {
          include: {
            user: { select: { email: true, fullName: true } },
          },
        },
      },
    });

    return relation;
  }

  /**
   * Mettre à jour le split de revenus d'un artiste du roster
   */
  async updateRosterSplit(userId: string, relationId: string, artistSplitPct: number) {
    const label = await prisma.labelProfile.findUnique({ where: { userId } });
    if (!label) throw new Error('Profil label introuvable');

    const relation = await prisma.labelArtistRelation.findFirst({
      where: { id: relationId, labelId: label.id },
    });
    if (!relation) throw new Error('Relation artiste introuvable pour ce label');

    const artistSplit = Math.round(Number(artistSplitPct));
    if (Number.isNaN(artistSplit) || artistSplit < 0 || artistSplit > 100) {
      throw new Error('Le pourcentage artiste doit être compris entre 0 et 100');
    }

    return prisma.labelArtistRelation.update({
      where: { id: relationId },
      data: {
        artistSplitPct: artistSplit,
        labelSplitPct: 100 - artistSplit,
      },
    });
  }
}

export const labelService = new LabelService();
