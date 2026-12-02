import { prisma } from '../../database/prisma.service';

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

export class CommunityService {
  async listPosts() {
    const posts = await prisma.communityPost.findMany({
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            role: true,
            boostScore: true,
            avatarUrl: true,
            artistProfile: { select: { stageName: true, isVerifiedArtist: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });

    return posts.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.imageUrl,
      createdAt: p.createdAt,
      author: {
        id: p.author.id,
        name: p.author.artistProfile?.stageName || p.author.fullName,
        role: p.author.role,
        boostScore: p.author.boostScore,
        isVerifiedArtist: Boolean(p.author.artistProfile?.isVerifiedArtist),
        avatarUrl: p.author.avatarUrl,
      },
    }));
  }

  async createPost(userId: string, content: string, imageUrl?: string) {
    const trimmed = content?.trim();
    if (!trimmed) {
      throw new Error('Le message ne peut pas être vide.');
    }

    const { cleanContent, hasPhoneNumber } = moderateCommunityText(trimmed);
    if (hasPhoneNumber) {
      throw new Error(
        'La publication de numéros de téléphone est interdite dans Les CashPlayers pour prévenir les arnaques.'
      );
    }

    const post = await prisma.communityPost.create({
      data: {
        authorId: userId,
        content: cleanContent,
        imageUrl: imageUrl?.trim() || null,
      },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            role: true,
            boostScore: true,
            avatarUrl: true,
            artistProfile: { select: { stageName: true, isVerifiedArtist: true } },
          },
        },
      },
    });

    return {
      id: post.id,
      content: post.content,
      imageUrl: post.imageUrl,
      createdAt: post.createdAt,
      author: {
        id: post.author.id,
        name: post.author.artistProfile?.stageName || post.author.fullName,
        role: post.author.role,
        boostScore: post.author.boostScore,
        isVerifiedArtist: Boolean(post.author.artistProfile?.isVerifiedArtist),
        avatarUrl: post.author.avatarUrl,
      },
    };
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
    return prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: avatarUrl.trim() || null },
      select: { id: true, avatarUrl: true, boostScore: true },
    });
  }
}

export const communityService = new CommunityService();
