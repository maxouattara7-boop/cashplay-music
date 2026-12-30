import { prisma } from '../../database/prisma.service';
import { assertSafeUrl } from '../../middlewares/security.middleware';

const FORBIDDEN_WORDS = [
  'connard',
  'salope',
  'putain',
  'encule',
  'batard',
  'nique',
  'merde',
];

const PHONE_REGEX = /(?:\+?\d[\d\s\-().]{6,}\d)/;

export function moderateCommunityText(text: string): {
  cleanContent: string;
  hasPhoneNumber: boolean;
} {
  const hasPhoneNumber = PHONE_REGEX.test(text);
  let cleanContent = text;
  for (const word of FORBIDDEN_WORDS) {
    const regex = new RegExp(`\\b${word}\\w*`, 'gi');
    cleanContent = cleanContent.replace(regex, '***');
  }
  return { cleanContent, hasPhoneNumber };
}

export function getAccountTitle(role: string, isVerifiedArtist?: boolean): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrateur';
    case 'LABEL':
      return 'Label';
    case 'ARTIST':
      return isVerifiedArtist ? 'Artiste vérifié' : 'Artiste non vérifié';
    default:
      return 'Mélomane';
  }
}

function serializePost(p: any, viewerUserId?: string) {
  const isVerifiedArtist = Boolean(p.author.artistProfile?.isVerifiedArtist);
  const likes = Array.isArray(p.likes) ? p.likes : [];
  return {
    id: p.id,
    content: p.content,
    imageUrl: p.imageUrl,
    parentId: p.parentId || null,
    parent: p.parent
      ? {
          id: p.parent.id,
          content: p.parent.content,
          authorName:
            p.parent.author?.artistProfile?.stageName ||
            p.parent.author?.labelProfile?.labelName ||
            p.parent.author?.fullName ||
            'Membre',
          accountTitle: getAccountTitle(
            p.parent.author?.role || 'AUDITOR',
            Boolean(p.parent.author?.artistProfile?.isVerifiedArtist)
          ),
        }
      : null,
    likesCount: likes.length,
    isLikedByMe: viewerUserId ? likes.some((l: any) => l.userId === viewerUserId) : false,
    createdAt: p.createdAt,
    author: {
      id: p.author.id,
      artistId: p.author.artistProfile?.id || null,
      name:
        p.author.artistProfile?.stageName ||
        p.author.labelProfile?.labelName ||
        p.author.fullName,
      role: p.author.role,
      accountTitle: getAccountTitle(p.author.role, isVerifiedArtist),
      boostScore: p.author.boostScore,
      isVerifiedArtist,
      avatarUrl: p.author.avatarUrl || p.author.artistProfile?.photoProUrl || null,
    },
  };
}

const POST_INCLUDE = {
  author: {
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
  likes: {
    select: { userId: true },
  },
  parent: {
    select: {
      id: true,
      content: true,
      author: {
        select: {
          fullName: true,
          role: true,
          artistProfile: { select: { stageName: true, isVerifiedArtist: true } },
          labelProfile: { select: { labelName: true } },
        },
      },
    },
  },
};

export class CommunityService {
  async checkParticipationEligibility(
    userId: string
  ): Promise<{ eligible: boolean; reason?: string }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        artistProfile: {
          select: {
            id: true,
            _count: { select: { tracks: true, releases: true } },
          },
        },
        labelProfile: {
          select: { isSubscriptionActive: true },
        },
        _count: {
          select: { purchasedTracks: true },
        },
      },
    });

    if (!user) {
      return { eligible: false, reason: 'Compte introuvable.' };
    }
    if (user.role === 'ADMIN') {
      return { eligible: true };
    }
    if (user.role === 'LABEL') {
      if (user.labelProfile?.isSubscriptionActive) {
        return { eligible: true };
      }
      return {
        eligible: false,
        reason: 'Activez votre abonnement Label pour participer à la communauté.',
      };
    }
    if (user.role === 'ARTIST') {
      const tracksCount = user.artistProfile?._count?.tracks || 0;
      const releasesCount = user.artistProfile?._count?.releases || 0;
      if (tracksCount > 0 || releasesCount > 0) {
        return { eligible: true };
      }
      return {
        eligible: false,
        reason: 'Publiez au moins une chanson pour participer à la communauté.',
      };
    }

    if ((user._count?.purchasedTracks || 0) > 0) {
      return { eligible: true };
    }
    const completedOrders = await prisma.order.count({
      where: { userId, status: 'COMPLETED' },
    });
    if (completedOrders > 0) {
      return { eligible: true };
    }
    return {
      eligible: false,
      reason: 'Achetez au moins une chanson pour participer à la communauté.',
    };
  }

  async listPosts(viewerUserId?: string) {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    await prisma.communityPost
      .deleteMany({ where: { createdAt: { lt: sevenDaysAgo } } })
      .catch(() => null);

    const posts = await prisma.communityPost.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      include: POST_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return posts.map((p) => serializePost(p, viewerUserId));
  }

  async deletePost(userId: string, postId: string) {
    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });
    if (!post) {
      throw new Error('Message introuvable.');
    }
    if (post.authorId !== userId) {
      throw new Error('Vous ne pouvez supprimer que vos propres messages.');
    }
    await prisma.communityPost.delete({ where: { id: postId } });
    return { deleted: true, postId };
  }

  async createPost(
    userId: string,
    content: string,
    imageUrl?: string,
    parentId?: string
  ) {
    const eligibility = await this.checkParticipationEligibility(userId);
    if (!eligibility.eligible) {
      throw new Error(
        eligibility.reason || 'Participation réservée aux membres actifs.'
      );
    }

    const trimmed = content?.trim();
    if (!trimmed) {
      throw new Error('Le message ne peut pas être vide.');
    }
    if (trimmed.length > 1200) {
      throw new Error('Le message ne doit pas dépasser 1200 caractères.');
    }
    const safeImageUrl = assertSafeUrl(imageUrl, 'URL de photo');

    const { cleanContent, hasPhoneNumber } = moderateCommunityText(trimmed);
    if (hasPhoneNumber) {
      throw new Error(
        'La publication de numéros de téléphone est interdite dans Les CashPlayers pour prévenir les arnaques.'
      );
    }

    if (parentId) {
      const parentExists = await prisma.communityPost.findUnique({
        where: { id: parentId },
        select: { id: true },
      });
      if (!parentExists) {
        throw new Error('Le message cité est introuvable.');
      }
    }

    const post = await prisma.communityPost.create({
      data: {
        authorId: userId,
        content: cleanContent,
        imageUrl: safeImageUrl,
        parentId: parentId || null,
      },
      include: POST_INCLUDE,
    });

    // Notifier tous les autres utilisateurs de la plateforme
    if (prisma.notification) {
      prisma.user
        .findMany({
          where: { id: { not: userId } },
          select: { id: true },
        })
        .then((users) => {
          if (users.length === 0) return;
          return prisma.notification.createMany({
            data: users.map((u) => ({
              userId: u.id,
              title: 'Nouvelle publication dans Les CashPlayers',
              message: `${post.author?.fullName || 'Un membre'} a publié dans Les CashPlayers. Cliquez pour interagir ou acheter un titre afin de participer.`,
              type: 'COMMUNITY_POST',
              linkUrl: '/cashplayers',
            })),
          });
        })
        .catch(() => null);
    }

    return serializePost(post, userId);
  }

  async toggleLike(userId: string, postId: string) {
    const eligibility = await this.checkParticipationEligibility(userId);
    if (!eligibility.eligible) {
      throw new Error(
        eligibility.reason || 'Participation réservée aux membres actifs.'
      );
    }

    const existing = await prisma.communityPostLike.findUnique({
      where: { postId_userId: { postId, userId } },
    });

    let liked = false;
    if (existing) {
      await prisma.communityPostLike.delete({ where: { id: existing.id } });
      liked = false;
    } else {
      await prisma.communityPostLike.create({ data: { postId, userId } });
      liked = true;
    }

    const likesCount = await prisma.communityPostLike.count({
      where: { postId },
    });

    return { postId, liked, likesCount };
  }

  async getMyMelomaneProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        role: true,
        boostScore: true,
        avatarUrl: true,
        referralCode: true,
        comments: {
          include: { track: { select: { id: true, title: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        communityPosts: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });
    if (!user) throw new Error('Profil utilisateur introuvable');
    return user;
  }

  async updateMyAvatar(userId: string, avatarUrl: string) {
    const cleanUrl = avatarUrl.trim() || null;
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: cleanUrl },
      select: { id: true, avatarUrl: true, boostScore: true, role: true },
    });
    if (updated.role === 'ARTIST') {
      await prisma.artistProfile
        .updateMany({
          where: { userId },
          data: { photoProUrl: cleanUrl },
        })
        .catch(() => null);
    }
    return updated;
  }
}

export const communityService = new CommunityService();
