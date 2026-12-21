import { prisma } from '../../database/prisma.service';
import { ReleaseStatus, ReleaseType } from '@prisma/client';

export class PlaylistService {
  /**
   * Synchronise automatiquement les playlists par genre à partir des singles approuvés
   */
  async syncAutoGenrePlaylists() {
    const approvedTracks = await prisma.track.findMany({
      where: {
        release: {
          status: ReleaseStatus.APPROVED,
          type: ReleaseType.SINGLE,
        },
      },
      include: {
        release: {
          select: { genre: true, coverUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const byGenre = new Map<string, typeof approvedTracks>();
    for (const tr of approvedTracks) {
      const genre = (tr.release?.genre || 'Afrobeats').trim();
      const list = byGenre.get(genre) || [];
      list.push(tr);
      byGenre.set(genre, list);
    }

    for (const [genre, tracks] of byGenre.entries()) {
      let playlist = await prisma.playlist.findFirst({
        where: { isAuto: true, genre },
      });

      if (!playlist) {
        playlist = await prisma.playlist.create({
          data: {
            title: `Découverte ${genre}`,
            genre,
            coverUrl: tracks[0]?.release?.coverUrl || '/cashplay-logo.jpg',
            priceXOF: 2000,
            isAuto: true,
            isSpecial: false,
          },
        });
      }

      for (let i = 0; i < tracks.length; i++) {
        await prisma.playlistTrack.upsert({
          where: {
            playlistId_trackId: {
              playlistId: playlist.id,
              trackId: tracks[i].id,
            },
          },
          update: { position: i + 1 },
          create: {
            playlistId: playlist.id,
            trackId: tracks[i].id,
            position: i + 1,
          },
        });
      }
    }
  }

  async getPublicPlaylists(userId?: string) {
    await this.syncAutoGenrePlaylists().catch(() => null);

    const now = new Date();
    const playlists = await prisma.playlist.findMany({
      where: { isHidden: false },
      include: {
        tracks: {
          include: {
            track: {
              include: {
                artist: { select: { id: true, stageName: true } },
                release: { select: { coverUrl: true, genre: true } },
              },
            },
          },
          orderBy: { position: 'asc' },
        },
        purchases: userId
          ? {
              where: {
                userId,
                expiresAt: { gt: now },
              },
              orderBy: { expiresAt: 'desc' },
              take: 1,
            }
          : false,
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    return playlists
      .filter((p) => p.tracks.length > 0)
      .map((p) => {
        const activePurchase = Array.isArray((p as any).purchases) ? (p as any).purchases[0] : null;
        const hasActiveAccess = Boolean(activePurchase);
        return {
          id: p.id,
          title: p.title,
          genre: p.genre,
          coverUrl: p.coverUrl,
          priceXOF: Math.min(2000, p.priceXOF),
          isAuto: p.isAuto,
          isSpecial: p.isSpecial,
          isFeatured: p.isFeatured,
          hasActiveAccess,
          expiresAt: activePurchase?.expiresAt || null,
          tracks: p.tracks.map((pt) => ({
            id: pt.track.id,
            title: pt.track.title,
            artistId: pt.track.artistId,
            artistName: pt.track.artist?.stageName || 'Artiste CashPlay',
            coverUrl: pt.track.release?.coverUrl || p.coverUrl,
            audioPreviewUrl: pt.track.audioPreviewUrl,
            audioUrl: hasActiveAccess ? pt.track.audioMasterUrl : pt.track.audioPreviewUrl,
            durationSeconds: hasActiveAccess ? pt.track.durationSeconds : 30,
          })),
        };
      });
  }

  async getAdminPlaylists() {
    await this.syncAutoGenrePlaylists().catch(() => null);
    return prisma.playlist.findMany({
      include: {
        tracks: {
          include: {
            track: {
              include: {
                artist: { select: { id: true, stageName: true } },
              },
            },
          },
          orderBy: { position: 'asc' },
        },
        _count: { select: { purchases: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async createSpecialPlaylist(data: {
    title: string;
    coverUrl: string;
    priceXOF?: number;
    trackIds: string[];
    isFeatured?: boolean;
  }) {
    if (!data.title?.trim() || !data.trackIds || data.trackIds.length === 0) {
      throw new Error('Titre et au moins une chanson requis pour créer une playlist.');
    }

    const cappedPrice = Math.min(2000, Math.max(100, Math.round(Number(data.priceXOF) || 2000)));
    return prisma.playlist.create({
      data: {
        title: data.title.trim(),
        coverUrl: data.coverUrl?.trim() || '/cashplay-logo.jpg',
        priceXOF: cappedPrice,
        isAuto: false,
        isSpecial: true,
        isFeatured: Boolean(data.isFeatured),
        tracks: {
          create: data.trackIds.map((trackId, idx) => ({
            trackId,
            position: idx + 1,
          })),
        },
      },
      include: { tracks: true },
    });
  }

  async updatePlaylist(
    id: string,
    data: {
      title?: string;
      coverUrl?: string;
      priceXOF?: number;
      isHidden?: boolean;
      isFeatured?: boolean;
      trackIds?: string[];
    }
  ) {
    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title.trim();
    if (data.coverUrl !== undefined) updateData.coverUrl = data.coverUrl.trim();
    if (data.priceXOF !== undefined) {
      updateData.priceXOF = Math.min(2000, Math.max(100, Math.round(Number(data.priceXOF))));
    }
    if (typeof data.isHidden === 'boolean') updateData.isHidden = data.isHidden;
    if (typeof data.isFeatured === 'boolean') updateData.isFeatured = data.isFeatured;

    if (Array.isArray(data.trackIds)) {
      await prisma.playlistTrack.deleteMany({ where: { playlistId: id } });
      if (data.trackIds.length > 0) {
        await prisma.playlistTrack.createMany({
          data: data.trackIds.map((trackId, idx) => ({
            playlistId: id,
            trackId,
            position: idx + 1,
          })),
        });
      }
    }

    return prisma.playlist.update({
      where: { id },
      data: updateData,
      include: { tracks: true },
    });
  }

  async deletePlaylist(id: string) {
    await prisma.playlist.delete({ where: { id } });
    return { deleted: true, id };
  }
}

export const playlistService = new PlaylistService();
