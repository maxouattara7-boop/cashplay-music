import { prisma } from '../../database/prisma.service';
import { UserRole } from '@prisma/client';

const DEFAULT_GENRES = [
  'Afrobeats',
  'Coupé-Décalé',
  'Zouglou',
  'Mandingue',
  'Hip-Hop Africain',
  'Rap / Trap',
  'R&B / Soul',
  'Gospel',
  'Amapiano',
  'Reggae / Dancehall',
  'Pop',
  'Traditionnel',
];

export class PlatformService {
  async ensureDefaultGenres() {
    if (!prisma.musicGenre) return;
    try {
      const count = await prisma.musicGenre.count();
      if (count === 0) {
        for (const name of DEFAULT_GENRES) {
          await prisma.musicGenre
            .upsert({
              where: { name },
              update: {},
              create: { name },
            })
            .catch(() => null);
        }
      }
    } catch {
      // Ignore during tests
    }
  }

  async getGenresWithCounts() {
    await this.ensureDefaultGenres();
    const [genres, tracks] = await Promise.all([
      prisma.musicGenre.findMany({ orderBy: { name: 'asc' } }),
      prisma.track.findMany({
        select: { release: { select: { genre: true } } },
      }),
    ]);

    const countMap = new Map<string, number>();
    for (const t of tracks) {
      const g = (t.release?.genre || '').trim().toLowerCase();
      if (!g) continue;
      countMap.set(g, (countMap.get(g) || 0) + 1);
    }

    return genres.map((g) => ({
      id: g.id,
      name: g.name,
      tracksCount: countMap.get(g.name.trim().toLowerCase()) || 0,
    }));
  }

  async addGenre(name: string) {
    const clean = (name || '').trim();
    if (!clean) throw new Error('Le nom du genre musical est requis.');
    const existing = await prisma.musicGenre.findFirst({
      where: { name: { equals: clean, mode: 'insensitive' } },
    });
    if (existing) throw new Error('Ce genre musical existe déjà.');
    return prisma.musicGenre.create({ data: { name: clean } });
  }

  async renameGenre(id: string, newName: string) {
    const clean = (newName || '').trim();
    if (!clean) throw new Error('La nouvelle dénomination est requise.');
    const genre = await prisma.musicGenre.findUnique({ where: { id } });
    if (!genre) throw new Error('Genre introuvable.');

    const oldName = genre.name;
    const updated = await prisma.musicGenre.update({
      where: { id },
      data: { name: clean },
    });

    await prisma.release.updateMany({
      where: { genre: { equals: oldName, mode: 'insensitive' } },
      data: { genre: clean },
    });
    await prisma.playlist.updateMany({
      where: { genre: { equals: oldName, mode: 'insensitive' } },
      data: { genre: clean },
    });

    return updated;
  }

  async getPartnerLogos() {
    if (!prisma.partnerLogo) return [];
    return prisma.partnerLogo.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async addPartnerLogo(name: string, logoUrl: string, websiteUrl?: string) {
    if (!name?.trim() || !logoUrl?.trim()) {
      throw new Error('Nom de la marque et logo requis.');
    }
    return prisma.partnerLogo.create({
      data: {
        name: name.trim(),
        logoUrl: logoUrl.trim(),
        websiteUrl: websiteUrl?.trim() || null,
      },
    });
  }

  async deletePartnerLogo(id: string) {
    await prisma.partnerLogo.delete({ where: { id } });
    return { deleted: true };
  }

  async sendWeeklyArtistLabelDigests() {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [artists, labels] = await Promise.all([
      prisma.artistProfile.findMany({
        include: {
          tracks: { select: { id: true, viewCount: true, saleCount: true, streamCount: true } },
        },
      }),
      prisma.labelProfile.findMany({
        include: {
          releases: {
            include: {
              tracks: { select: { id: true, viewCount: true, saleCount: true, streamCount: true } },
            },
          },
        },
      }),
    ]);

    let sent = 0;

    for (const artist of artists) {
      const trackIds = artist.tracks.map((t) => t.id);
      const weeklyStreams =
        trackIds.length > 0
          ? await prisma.trackStreamLog.count({
              where: { trackId: { in: trackIds }, createdAt: { gte: weekAgo } },
            })
          : 0;
      const weeklyPurchases =
        trackIds.length > 0
          ? await prisma.purchasedTrack.count({
              where: { trackId: { in: trackIds }, createdAt: { gte: weekAgo } },
            })
          : 0;
      const totalViews = artist.tracks.reduce((s, t) => s + (t.viewCount || 0), 0);

      await prisma.notification.create({
        data: {
          userId: artist.userId,
          title: 'Bilan hebdomadaire de votre catalogue',
          message: `Cette semaine vous avez eu ${totalViews} vues, ${weeklyPurchases} achats et ${weeklyStreams} écoutes sur l'ensemble de votre catalogue. Consultez votre tableau de bord pour plus de détails.`,
          type: 'WEEKLY_DIGEST',
          linkUrl: '/dashboard/artist',
        },
      });
      sent++;
    }

    for (const label of labels) {
      const trackIds = label.releases.flatMap((r) => r.tracks.map((t) => t.id));
      const weeklyStreams =
        trackIds.length > 0
          ? await prisma.trackStreamLog.count({
              where: { trackId: { in: trackIds }, createdAt: { gte: weekAgo } },
            })
          : 0;
      const weeklyPurchases =
        trackIds.length > 0
          ? await prisma.purchasedTrack.count({
              where: { trackId: { in: trackIds }, createdAt: { gte: weekAgo } },
            })
          : 0;
      const totalViews = label.releases.reduce(
        (s, r) => s + r.tracks.reduce((ts, t) => ts + (t.viewCount || 0), 0),
        0
      );

      await prisma.notification.create({
        data: {
          userId: label.userId,
          title: 'Bilan hebdomadaire de votre catalogue Label',
          message: `Cette semaine vous avez eu ${totalViews} vues, ${weeklyPurchases} achats et ${weeklyStreams} écoutes sur l'ensemble de votre catalogue. Consultez votre tableau de bord pour plus de détails.`,
          type: 'WEEKLY_DIGEST',
          linkUrl: '/dashboard/label',
        },
      });
      sent++;
    }

    return { sentCount: sent, roleTypes: [UserRole.ARTIST, UserRole.LABEL] };
  }
}

export const platformService = new PlatformService();
