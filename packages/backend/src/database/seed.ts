import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { prisma } from './prisma.service';

export async function seedDatabase(): Promise<void> {
  const defaultPasswordHash = await bcrypt.hash('CashPlay2026!', 10);

  // 1. Comptes de base (Admin, Auditeur, Artiste Jodala, Label Destiny Prod)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@cashplay.africa' },
    update: {},
    create: {
      email: 'admin@cashplay.africa',
      phone: '+22670000000',
      fullName: 'Administrateur CashPlay',
      passwordHash: defaultPasswordHash,
      role: UserRole.ADMIN,
      isVerified: true,
      referralCode: 'ADMIN-CASHPLAY',
    },
  });

  await prisma.user.upsert({
    where: { email: 'auditeur@cashplay.africa' },
    update: {},
    create: {
      email: 'auditeur@cashplay.africa',
      phone: '+22670111111',
      fullName: 'Maxime Ouattara',
      passwordHash: defaultPasswordHash,
      role: UserRole.AUDITOR,
      isVerified: true,
      referralCode: 'CASHPLAY-BF-77',
    },
  });

  const legacyArtistEmails = [
    'floby@cashplay.africa',
    'amzy@cashplay.africa',
    'smarty@cashplay.africa',
  ];

  await prisma.user.updateMany({
    where: { email: { in: legacyArtistEmails } },
    data: { phone: null },
  });

  const artistJodalaUser = await prisma.user.upsert({
    where: { email: 'jodala@cashplay.africa' },
    update: {},
    create: {
      email: 'jodala@cashplay.africa',
      phone: '+22670222222',
      fullName: 'Jodala',
      passwordHash: defaultPasswordHash,
      role: UserRole.ARTIST,
      isVerified: true,
      referralCode: 'JODALA-BF',
    },
  });

  const labelUser = await prisma.user.upsert({
    where: { email: 'label@cashplay.africa' },
    update: {},
    create: {
      email: 'label@cashplay.africa',
      phone: '+22676987654',
      fullName: 'Destiny Prod',
      passwordHash: defaultPasswordHash,
      role: UserRole.LABEL,
      isVerified: true,
      referralCode: 'DESTINY-LABEL',
    },
  });

  // 2. Profils Artiste (Jodala) & Label (Destiny Prod) initialisés à 0 FCFA
  const jodalaProfile = await prisma.artistProfile.upsert({
    where: { userId: artistJodalaUser.id },
    update: {},
    create: {
      userId: artistJodalaUser.id,
      stageName: 'Jodala',
      bio: 'Artiste créateur officiel sur CashPlay Music.',
      withdrawableXOF: 0,
      isVerifiedArtist: true,
    },
  });

  // Supprimer les anciens comptes artistes démo (Floby, Amzy, Smarty) s'ils existent encore
  await prisma.user.deleteMany({
    where: { email: { in: legacyArtistEmails } },
  });

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  const labelProfile = await prisma.labelProfile.upsert({
    where: { userId: labelUser.id },
    update: {},
    create: {
      userId: labelUser.id,
      labelName: 'Destiny Prod',
      isSubscriptionActive: true,
      subscriptionExpiresAt: nextYear,
      withdrawableXOF: 0,
    },
  });

  // Relation Label <-> Artiste Jodala
  await prisma.labelArtistRelation.upsert({
    where: {
      labelId_artistId: { labelId: labelProfile.id, artistId: jodalaProfile.id },
    },
    update: {},
    create: {
      labelId: labelProfile.id,
      artistId: jodalaProfile.id,
      artistSplitPct: 70,
      labelSplitPct: 30,
    },
  });

  void adminUser;
}

/**
 * Purge toutes les œuvres, commentaires, transactions, retraits, comptes de test et logs fictifs
 * pour repartir sur une base de production propre, tout en conservant le(s) compte(s) Admin actif(s).
 */
export async function purgeDemoData(preserveAdminId?: string): Promise<{ ok: boolean }> {
  await prisma.trackCommentLike.deleteMany({});
  await prisma.trackComment.deleteMany({});
  await prisma.trackLike.deleteMany({});
  await prisma.trackStreamLog.deleteMany({});
  await prisma.boostLog.deleteMany({});
  await prisma.communityPostLike.deleteMany({});
  await prisma.communityPost.deleteMany({});
  await prisma.playlistTrack.deleteMany({});
  await prisma.playlistPurchase.deleteMany({});
  await prisma.playlist.deleteMany({});
  await prisma.donation.deleteMany({});
  await prisma.purchasedTrack.deleteMany({});
  await prisma.purchasedRelease.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.payout.deleteMany({});
  await prisma.affiliation.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.userSuggestion.deleteMany({});
  await prisma.track.deleteMany({});
  await prisma.release.deleteMany({});
  await prisma.adBanner.deleteMany({});
  await prisma.audioAd.deleteMany({});
  await prisma.alloMusicPayout.deleteMany({});
  await prisma.alloMusicRequest.deleteMany({});
  await prisma.alloMusicAccount.deleteMany({});
  await prisma.adminAuditLog.deleteMany({});
  await prisma.siteMetric.deleteMany({});
  await prisma.presenceSession.deleteMany({});
  await prisma.labelArtistRelation.deleteMany({});

  await prisma.user.deleteMany({
    where: preserveAdminId
      ? {
          AND: [
            { id: { not: preserveAdminId } },
            {
              OR: [{ role: { not: UserRole.ADMIN } }, { email: 'admin@cashplay.africa' }],
            },
          ],
        }
      : {
          OR: [{ role: { not: UserRole.ADMIN } }, { email: 'admin@cashplay.africa' }],
        },
  });

  await prisma.user.updateMany({ data: { boostScore: 0 } });
  await prisma.artistProfile.updateMany({ data: { withdrawableXOF: 0 } });
  await prisma.labelProfile.updateMany({ data: { withdrawableXOF: 0 } });

  return { ok: true };
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const userCount = await prisma.user.count();
  if (userCount === 0) {
    console.log('🌱 [CashPlay Music] Base vide détectée — création des comptes de base...');
    await seedDatabase();
    console.log('✅ [CashPlay Music] Comptes de base initialisés (sans œuvres fictives).');
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('✅ Seed CashPlay Music terminé (comptes de base uniquement).');
    })
    .catch((err) => {
      console.error('❌ Erreur lors du seed :', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
