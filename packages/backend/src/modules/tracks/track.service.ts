import { prisma } from '../../database/prisma.service';
import { appConfig } from '../../config/env';
import { getAccountTitle } from '../community/community.service';
import { ReleaseStatus } from '@prisma/client';
import { aggregateTopLocations } from '../../utils/geo.util';

export interface CreateTrackDTO {
  releaseId: string;
  artistId?: string;
  title: string;
  durationSeconds: number;
  trackNumber?: number;
  priceXOF?: number;
  isExplicit?: boolean;
  featuringNames?: string;
  audioMasterUrl: string;
  audioPreviewUrl: string;
}

const FORBIDDEN_STREAMING_DOMAINS = [
  'spotify.com',
  'open.spotify',
  'boomplay.com',
  'audiomack.com',
  'deezer.com',
  'music.apple.com',
  'tidal.com',
  'soundcloud.com',
];

function validateSocialUrl(url: string | undefined, platform: 'facebook' | 'snapchat' | 'youtube') {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  const lower = trimmed.toLowerCase();
  for (const forbidden of FORBIDDEN_STREAMING_DOMAINS) {
    if (lower.includes(forbidden)) {
      throw new Error(
        `Lien refusé pour ${platform} : les liens vers d'autres plateformes de streaming (${forbidden}) ne sont pas autorisés.`
      );
    }
  }
  return trimmed;
}

export class TrackService {
  async getPublicTracks(query?: {
    genre?: string;
    search?: string;
    limit?: number;
    viewerUserId?: string;
  }) {
    const releaseFilter: any = {
      status: ReleaseStatus.APPROVED,
    };
    if (query?.genre) {
      releaseFilter.genre = { equals: query.genre, mode: 'insensitive' };
    }
    const where: any = {
      release: releaseFilter,
    };
    if (query?.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { artist: { stageName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const tracks = await prisma.track.findMany({
      where,
      take: query?.limit || 50,
      select: {
        id: true,
        releaseId: true,
        artistId: true,
        title: true,
        durationSeconds: true,
        trackNumber: true,
        priceXOF: true,
        audioPreviewUrl: true,
        isPreOrder: true,
        isExplicit: true,
        featuringNames: true,
        viewCount: true,
        streamCount: true,
        saleCount: true,
        likeCount: true,
        createdAt: true,
        artist: { select: { id: true, stageName: true, photoProUrl: true, isVerifiedArtist: true } },
        release: {
          select: {
            id: true,
            title: true,
            coverUrl: true,
            genre: true,
            type: true,
            priceXOF: true,
            viewCount: true,
            isPreOrder: true,
            preOrderStartDate: true,
            officialReleaseDate: true,
            label: { select: { labelName: true } },
            tracks: {
              select: {
                id: true,
                title: true,
                durationSeconds: true,
                trackNumber: true,
                priceXOF: true,
                audioPreviewUrl: true,
                isExplicit: true,
              },
              orderBy: { trackNumber: 'asc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let likedTrackIds = new Set<string>();
    if (query?.viewerUserId && tracks.length > 0 && prisma.trackLike) {
      const likes = await prisma.trackLike
        .findMany({
          where: {
            userId: query.viewerUserId,
            trackId: { in: tracks.map((t) => t.id) },
          },
          select: { trackId: true },
        })
        .catch(() => []);
      likedTrackIds = new Set(likes.map((l) => l.trackId));
    }

    return tracks.map((t) => ({
      ...t,
      likedByMe: likedTrackIds.has(t.id),
    }));
  }

  async toggleTrackLike(trackId: string, userId: string) {
    const track = await prisma.track.findUnique({
      where: { id: trackId },
      select: { id: true, likeCount: true },
    });
    if (!track) {
      throw new Error('Morceau introuvable');
    }

    const existing = await prisma.trackLike.findUnique({
      where: { trackId_userId: { trackId, userId } },
      select: { id: true },
    });

    if (existing) {
      await prisma.trackLike.delete({ where: { id: existing.id } });
      const nextCount = Math.max(0, (track.likeCount || 0) - 1);
      await prisma.track.update({
        where: { id: trackId },
        data: { likeCount: nextCount },
      });
      return { id: trackId, likeCount: nextCount, likedByMe: false };
    } else {
      await prisma.trackLike.create({ data: { trackId, userId } });
      const updated = await prisma.track.update({
        where: { id: trackId },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });
      return { id: trackId, likeCount: updated.likeCount, likedByMe: true };
    }
  }

  async getMyPurchasedTracks(userId: string) {
    return prisma.purchasedTrack.findMany({
      where: { userId },
      include: {
        track: {
          include: {
            artist: { select: { stageName: true, photoProUrl: true } },
            release: { select: { title: true, coverUrl: true, genre: true, type: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getArtistDashboardData(userId: string) {
    const artist = await prisma.artistProfile.findUnique({
      where: { userId },
      include: {
        releases: {
          include: { tracks: true },
          orderBy: { createdAt: 'desc' },
        },
        tracks: {
          include: { release: true },
          orderBy: { createdAt: 'desc' },
        },
        payouts: {
          orderBy: { createdAt: 'desc' },
        },
        labelRelations: {
          select: { labelId: true, labelSplitPct: true },
        },
      },
    });

    if (!artist) {
      throw new Error('Profil artiste introuvable');
    }

    const totalPayments = artist.tracks.reduce((sum, t) => sum + t.saleCount, 0);
    const totalGrossXOF = artist.tracks.reduce((sum, t) => sum + t.saleCount * t.priceXOF, 0);
    const totalStreams = artist.tracks.reduce((sum, t) => sum + t.streamCount, 0);
    const totalViews = artist.tracks.reduce((sum, t) => sum + (t.viewCount || 0), 0);
    const totalWithdrawnXOF = artist.payouts
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + p.amountXOF, 0);

    const getArtistShare = (netAmount: number, labelId?: string | null) => {
      if (!labelId) return netAmount;
      const relation = (artist.labelRelations || []).find((lr) => lr.labelId === labelId);
      const labelPct = relation?.labelSplitPct ?? 30;
      const labelPart = Math.floor((netAmount * labelPct) / 100);
      return netAmount - labelPart;
    };

    let salesRevenueXOF = 0;
    const enrichedTracks = artist.tracks.map((t) => {
      const grossRevenueXOF = t.saleCount * t.priceXOF;
      const creatorNet = Math.floor(
        (grossRevenueXOF * appConfig.commission.creatorPercent) / 100
      );
      const artistNetRevenueXOF = getArtistShare(creatorNet, t.release?.labelId);
      salesRevenueXOF += artistNetRevenueXOF;
      return {
        ...t,
        paymentsCount: t.saleCount,
        grossRevenueXOF,
        artistNetRevenueXOF,
      };
    });

    let playlistRevenueXOF = 0;
    if (prisma.playlistPurchase) {
      try {
        const playlistPurchases = await prisma.playlistPurchase.findMany({
          where: {
            playlist: {
              tracks: {
                some: {
                  track: { artistId: artist.id },
                },
              },
            },
          },
          include: {
            playlist: {
              include: {
                tracks: {
                  include: {
                    track: {
                      select: {
                        artistId: true,
                        release: { select: { labelId: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        });

        for (const purchase of playlistPurchases) {
          const plTracks = purchase.playlist?.tracks || [];
          const uniqueArtistIds = Array.from(
            new Set(plTracks.map((pt) => pt.track?.artistId).filter(Boolean) as string[])
          );
          if (uniqueArtistIds.length === 0) continue;
          const creatorPool = Math.floor(
            (purchase.amountXOF * appConfig.commission.creatorPercent) / 100
          );
          const perArtistShare = Math.floor(creatorPool / uniqueArtistIds.length);
          const myTrackLabelId = plTracks.find(
            (pt) => pt.track?.artistId === artist.id && pt.track?.release?.labelId
          )?.track?.release?.labelId;
          playlistRevenueXOF += getArtistShare(perArtistShare, myTrackLabelId);
        }
      } catch {
        // Ignore si playlistPurchase non mocké dans les tests unitaires
      }
    }

    const totalGeneratedXOF = salesRevenueXOF + playlistRevenueXOF;

    let topLocations: Array<{ city: string; country: string; count: number }> = [];
    if (prisma.trackStreamLog) {
      try {
        const logs = await prisma.trackStreamLog.findMany({
          where: {
            artistId: artist.id,
            OR: [{ city: { not: null } }, { country: { not: null } }],
          },
          select: { city: true, country: true },
        });
        topLocations = aggregateTopLocations(logs, 5);
      } catch {
        // Ignore si trackStreamLog non mocké
      }
    }

    return {
      profile: {
        id: artist.id,
        stageName: artist.stageName,
        bio: artist.bio,
        photoProUrl: artist.photoProUrl,
        cardPhotoUrl: artist.cardPhotoUrl,
        isVerifiedArtist: artist.isVerifiedArtist,
        facebookUrl: artist.facebookUrl,
        snapchatUrl: artist.snapchatUrl,
        youtubeUrl: artist.youtubeUrl,
        withdrawableXOF: artist.withdrawableXOF,
        isClaimed: artist.isClaimed,
      },
      stats: {
        totalTracks: artist.tracks.length,
        totalSales: totalPayments,
        totalPayments,
        totalGrossXOF,
        salesRevenueXOF,
        playlistRevenueXOF,
        totalGeneratedXOF,
        totalStreams,
        totalViews,
        topLocations,
        withdrawableXOF: artist.withdrawableXOF,
        totalWithdrawnXOF,
      },
      releases: artist.releases,
      tracks: enrichedTracks,
      payouts: artist.payouts,
    };
  }

  async incrementStreamCount(
    id: string,
    userId: string,
    location?: { city?: string | null; country?: string | null }
  ) {
    if (!userId) {
      throw new Error('Achat requis pour comptabiliser une écoute');
    }
    const purchased = await prisma.purchasedTrack.findUnique({
      where: {
        userId_trackId: {
          userId,
          trackId: id,
        },
      },
      select: { id: true },
    });
    if (!purchased) {
      throw new Error('Achat requis pour comptabiliser une écoute');
    }

    const updated = await prisma.track.update({
      where: { id },
      data: { streamCount: { increment: 1 } },
      select: { id: true, streamCount: true, artistId: true },
    });
    if (prisma.trackStreamLog) {
      await prisma.trackStreamLog
        .create({
          data: {
            trackId: updated.id,
            artistId: updated.artistId || null,
            city: location?.city || null,
            country: location?.country || null,
          },
        })
        .catch(() => null);
    }
    return { id: updated.id, streamCount: updated.streamCount };
  }

  async getTrackById(id: string) {
    const track = await prisma.track.findUnique({
      where: { id },
      include: {
        artist: true,
        release: true,
      },
    });
    if (!track) throw new Error('Titre introuvable');
    return track;
  }

  async incrementViewCount(id: string) {
    const updated = await prisma.track.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
      select: { id: true, viewCount: true, releaseId: true },
    });
    if (updated.releaseId) {
      await prisma.release
        .update({
          where: { id: updated.releaseId },
          data: { viewCount: { increment: 1 } },
        })
        .catch(() => null);
    }
    return { id: updated.id, viewCount: updated.viewCount };
  }

  async getComments(trackId: string, viewerUserId?: string) {
    const comments = await prisma.trackComment.findMany({
      where: { trackId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            role: true,
            boostScore: true,
            avatarUrl: true,
            artistProfile: { select: { id: true, stageName: true, isVerifiedArtist: true, photoProUrl: true } },
            labelProfile: { select: { labelName: true } },
          },
        },
        likes: { select: { userId: true } },
        parent: {
          select: {
            id: true,
            content: true,
            user: {
              select: {
                fullName: true,
                artistProfile: { select: { stageName: true } },
                labelProfile: { select: { labelName: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return comments.map((c) => {
      const isVerifiedArtist = Boolean(c.user.artistProfile?.isVerifiedArtist);
      return {
        id: c.id,
        trackId: c.trackId,
        parentId: c.parentId,
        parent: c.parent
          ? {
              id: c.parent.id,
              content: c.parent.content,
              authorName:
                c.parent.user?.artistProfile?.stageName ||
                c.parent.user?.labelProfile?.labelName ||
                c.parent.user?.fullName ||
                'Membre',
            }
          : null,
        likesCount: c.likes?.length ?? 0,
        isLikedByMe: viewerUserId ? c.likes?.some((l) => l.userId === viewerUserId) : false,
        content: c.content,
        createdAt: c.createdAt,
        author: {
          id: c.user.id,
          artistId: c.user.artistProfile?.id || null,
          name:
            c.user.artistProfile?.stageName ||
            c.user.labelProfile?.labelName ||
            c.user.fullName,
          role: c.user.role,
          accountTitle: getAccountTitle(c.user.role, isVerifiedArtist),
          boostScore: c.user.boostScore,
          isVerifiedArtist,
          avatarUrl: c.user.avatarUrl || c.user.artistProfile?.photoProUrl || null,
        },
      };
    });
  }

  async addComment(trackId: string, userId: string, content: string, parentId?: string) {
    const trimmed = content?.trim();
    if (!trimmed) throw new Error('Le commentaire ne peut pas être vide');
    if (trimmed.length > 800) throw new Error('Le commentaire ne doit pas dépasser 800 caractères.');

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('Utilisateur introuvable');

    // Vérifier que l'utilisateur a acheté le titre (sauf si c'est l'artiste du morceau qui répond)
    const track = await prisma.track.findUnique({
      where: { id: trackId },
      include: { artist: true },
    });
    if (!track) throw new Error('Titre introuvable');

    const isTrackArtist = track.artist?.userId === userId;
    if (!isTrackArtist && user.role === 'AUDITOR') {
      const purchased = await prisma.purchasedTrack.findUnique({
        where: { userId_trackId: { userId, trackId } },
      });
      if (!purchased) {
        throw new Error('Achetez le titre pour pouvoir commenter.');
      }
    }

    const comment = await prisma.trackComment.create({
      data: {
        trackId,
        userId,
        parentId: parentId || null,
        content: trimmed,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            role: true,
            boostScore: true,
            avatarUrl: true,
            artistProfile: { select: { id: true, stageName: true, isVerifiedArtist: true, photoProUrl: true } },
            labelProfile: { select: { labelName: true } },
          },
        },
        likes: { select: { userId: true } },
        parent: {
          select: {
            id: true,
            content: true,
            user: {
              select: {
                fullName: true,
                artistProfile: { select: { stageName: true } },
                labelProfile: { select: { labelName: true } },
              },
            },
          },
        },
      },
    });

    // +5 Boosts au mélomane qui commente
    if (user.role === 'AUDITOR') {
      await prisma.user.update({
        where: { id: userId },
        data: { boostScore: { increment: 5 } },
      });
      if (prisma.boostLog) {
        await prisma.boostLog
          .create({ data: { userId, points: 5, reason: 'TRACK_COMMENT' } })
          .catch(() => null);
      }
    }

    const isVerifiedArtist = Boolean(comment.user.artistProfile?.isVerifiedArtist);
    return {
      id: comment.id,
      trackId: comment.trackId,
      parentId: comment.parentId,
      parent: comment.parent
        ? {
            id: comment.parent.id,
            content: comment.parent.content,
            authorName:
              comment.parent.user?.artistProfile?.stageName ||
              comment.parent.user?.labelProfile?.labelName ||
              comment.parent.user?.fullName ||
              'Membre',
          }
        : null,
      likesCount: 0,
      isLikedByMe: false,
      content: comment.content,
      createdAt: comment.createdAt,
      author: {
        id: comment.user.id,
        artistId: comment.user.artistProfile?.id || null,
        name:
          comment.user.artistProfile?.stageName ||
          comment.user.labelProfile?.labelName ||
          comment.user.fullName,
        role: comment.user.role,
        accountTitle: getAccountTitle(comment.user.role, isVerifiedArtist),
        boostScore: comment.user.boostScore + (user.role === 'AUDITOR' ? 5 : 0),
        isVerifiedArtist,
        avatarUrl: comment.user.avatarUrl || comment.user.artistProfile?.photoProUrl || null,
      },
    };
  }

  async searchArtists(q: string) {
    const query = q.trim();
    if (!query) return [];
    return prisma.artistProfile.findMany({
      where: {
        stageName: { contains: query, mode: 'insensitive' },
      },
      select: {
        id: true,
        stageName: true,
        isVerifiedArtist: true,
        photoProUrl: true,
      },
      take: 10,
      orderBy: { stageName: 'asc' },
    });
  }

  async getPublicArtistProfile(artistId: string) {
    const artist = await prisma.artistProfile.findUnique({
      where: { id: artistId },
      include: {
        releases: {
          where: { status: ReleaseStatus.APPROVED },
          include: { tracks: true },
          orderBy: { createdAt: 'desc' },
        },
        tracks: {
          where: { release: { status: ReleaseStatus.APPROVED } },
          include: { release: { select: { coverUrl: true, title: true, type: true, genre: true } } },
          orderBy: { createdAt: 'desc' },
        },
        labelRelations: {
          include: { label: { select: { labelName: true } } },
          take: 1,
        },
      },
    });

    if (!artist) throw new Error('Artiste introuvable');

    const totalFans = artist.tracks.reduce((sum, t) => sum + t.saleCount, 0);

    return {
      id: artist.id,
      stageName: artist.stageName,
      bio: artist.bio,
      photoProUrl: artist.photoProUrl,
      isVerifiedArtist: artist.isVerifiedArtist,
      facebookUrl: artist.facebookUrl,
      snapchatUrl: artist.snapchatUrl,
      youtubeUrl: artist.youtubeUrl,
      labelName: artist.labelRelations[0]?.label?.labelName || null,
      releasesCount: artist.releases.length,
      tracksCount: artist.tracks.length,
      totalFans,
      tracks: artist.tracks,
    };
  }

  async updateMyArtistProfile(
    userId: string,
    payload: {
      bio?: string;
      photoProUrl?: string;
      cardPhotoUrl?: string;
      facebookUrl?: string;
      snapchatUrl?: string;
      youtubeUrl?: string;
    }
  ) {
    const artist = await prisma.artistProfile.findUnique({ where: { userId } });
    if (!artist) throw new Error('Profil artiste introuvable');

    const facebookUrl = validateSocialUrl(payload.facebookUrl, 'facebook');
    const snapchatUrl = validateSocialUrl(payload.snapchatUrl, 'snapchat');
    const youtubeUrl = validateSocialUrl(payload.youtubeUrl, 'youtube');

    const updated = await prisma.artistProfile.update({
      where: { userId },
      data: {
        bio: payload.bio !== undefined ? payload.bio : artist.bio,
        photoProUrl: payload.photoProUrl !== undefined ? payload.photoProUrl : artist.photoProUrl,
        cardPhotoUrl: payload.cardPhotoUrl !== undefined ? payload.cardPhotoUrl : artist.cardPhotoUrl,
        facebookUrl: payload.facebookUrl !== undefined ? facebookUrl : artist.facebookUrl,
        snapchatUrl: payload.snapchatUrl !== undefined ? snapchatUrl : artist.snapchatUrl,
        youtubeUrl: payload.youtubeUrl !== undefined ? youtubeUrl : artist.youtubeUrl,
      },
    });

    if (payload.photoProUrl !== undefined) {
      await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: payload.photoProUrl || null },
      });
    }

    return updated;
  }

  async createTrack(artistUserId: string, data: CreateTrackDTO) {
    const artist = await prisma.artistProfile.findUnique({
      where: { userId: artistUserId },
    });

    let targetArtistId = data.artistId || artist?.id;
    if (!targetArtistId && data.releaseId) {
      const release = await prisma.release.findUnique({
        where: { id: data.releaseId },
        select: { artistId: true },
      });
      targetArtistId = release?.artistId || undefined;
    }

    // Créer automatiquement les artistes en featuring s'ils n'existent pas encore
    if (data.featuringNames?.trim()) {
      const names = data.featuringNames
        .split(/[,;&]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const name of names) {
        const existing = await prisma.artistProfile.findFirst({
          where: { stageName: { equals: name, mode: 'insensitive' } },
        });
        if (!existing) {
          const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          const featUser = await prisma.user.create({
            data: {
              email: `${slug || 'feat'}-${Date.now()}-${Math.floor(Math.random() * 1000)}@feat.cashplay.africa`,
              fullName: name,
              role: 'ARTIST',
            },
          });
          await prisma.artistProfile.create({
            data: {
              userId: featUser.id,
              stageName: name,
              isClaimed: false,
            },
          });
        }
      }
    }

    const track = await prisma.track.create({
      data: {
        releaseId: data.releaseId,
        artistId: targetArtistId,
        title: data.title,
        durationSeconds: data.durationSeconds,
        trackNumber: data.trackNumber || 1,
        priceXOF: data.priceXOF || 200,
        isExplicit: Boolean(data.isExplicit),
        featuringNames: data.featuringNames?.trim() || null,
        audioMasterUrl: data.audioMasterUrl,
        audioPreviewUrl: data.audioPreviewUrl,
      },
    });

    return track;
  }

  async supportArtist(
    donorId: string,
    artistId: string,
    amountXOF: number,
    paymentMethod?: string,
    message?: string
  ) {
    if (!Number.isFinite(amountXOF) || amountXOF < 100) {
      throw new Error('Le montant minimum de soutien est de 100 F CFA.');
    }

    const artist = await prisma.artistProfile.findUnique({ where: { id: artistId } });
    if (!artist) {
      throw new Error('Artiste introuvable');
    }

    const artistNetXOF = Math.floor(amountXOF * 0.8);

    const [donation] = await prisma.$transaction([
      prisma.donation.create({
        data: {
          donorId,
          artistId,
          amountXOF: Math.round(amountXOF),
          paymentMethod: paymentMethod || 'MOBILE_MONEY',
          message: message?.trim() || null,
          status: 'COMPLETED',
        },
      }),
      prisma.artistProfile.update({
        where: { id: artistId },
        data: { withdrawableXOF: { increment: artistNetXOF } },
      }),
      prisma.user.update({
        where: { id: donorId },
        data: { boostScore: { increment: 50 } },
      }),
    ]);

    return { donation, artistNetXOF, boostEarned: 50 };
  }

  async deleteComment(userId: string, commentId: string) {
    const comment = await prisma.trackComment.findUnique({
      where: { id: commentId },
      select: { id: true, userId: true },
    });
    if (!comment) throw new Error('Commentaire introuvable');
    if (comment.userId !== userId) {
      throw new Error('Vous ne pouvez supprimer que vos propres commentaires.');
    }
    await prisma.trackComment.delete({ where: { id: commentId } });
    return { deleted: true, commentId };
  }

  async toggleCommentLike(userId: string, commentId: string) {
    const comment = await prisma.trackComment.findUnique({
      where: { id: commentId },
      include: { track: { include: { artist: true } } },
    });
    if (!comment) throw new Error('Commentaire introuvable');

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('Utilisateur introuvable');

    const isTrackArtist = comment.track?.artist?.userId === userId;
    if (!isTrackArtist && user.role === 'AUDITOR') {
      const purchased = await prisma.purchasedTrack.findUnique({
        where: { userId_trackId: { userId, trackId: comment.trackId } },
      });
      if (!purchased) {
        throw new Error('Achetez ce titre pour liker les commentaires.');
      }
    }

    const existing = await prisma.trackCommentLike.findUnique({
      where: { commentId_userId: { commentId, userId } },
    });

    let liked = false;
    if (existing) {
      await prisma.trackCommentLike.delete({ where: { id: existing.id } });
    } else {
      await prisma.trackCommentLike.create({ data: { commentId, userId } });
      liked = true;
    }

    const likesCount = await prisma.trackCommentLike.count({ where: { commentId } });
    return { commentId, liked, likesCount };
  }

  async getRecommendations(userId: string) {
    const purchases = await prisma.purchasedTrack.findMany({
      where: { userId },
      include: {
        track: {
          select: {
            id: true,
            artistId: true,
            release: { select: { genre: true } },
          },
        },
      },
    });

    if (purchases.length === 0) {
      return [];
    }

    const purchasedIds = purchases.map((p) => p.trackId);
    const genreCounts = new Map<string, number>();
    for (const p of purchases) {
      const g = p.track?.release?.genre;
      if (g) genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    }

    const topGenres = [...genreCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([g]) => g);

    const candidates = await prisma.track.findMany({
      where: {
        id: { notIn: purchasedIds },
        release: {
          status: ReleaseStatus.APPROVED,
          ...(topGenres.length > 0 ? { genre: { in: topGenres } } : {}),
        },
      },
      include: {
        artist: { select: { id: true, stageName: true, photoProUrl: true, isVerifiedArtist: true } },
        release: { select: { id: true, title: true, coverUrl: true, type: true, genre: true, label: { select: { labelName: true } } } },
      },
      orderBy: [{ saleCount: 'desc' }, { streamCount: 'desc' }],
      take: 10,
    });

    return candidates;
  }
}

export const trackService = new TrackService();
