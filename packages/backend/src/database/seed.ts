import bcrypt from 'bcryptjs';
import {
  PrismaClient,
  ReleaseType,
  UserRole,
  PayoutStatus,
  PaymentStatus,
  ReleaseStatus,
  DspDeliveryStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

export async function seedDatabase(): Promise<void> {
  const defaultPasswordHash = await bcrypt.hash('CashPlay2026!', 10);

  // 1. Comptes de démonstration (Admin, Auditeur, Artiste, Label)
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

  const auditorUser = await prisma.user.upsert({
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

  // Libérer le numéro de téléphone avant la création de Jodala si les anciens comptes existent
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

  // 2. Profil Artiste (Jodala uniquement) & Label
  const jodalaProfile = await prisma.artistProfile.upsert({
    where: { userId: artistJodalaUser.id },
    update: {},
    create: {
      userId: artistJodalaUser.id,
      stageName: 'Jodala',
      bio: 'Artiste créateur officiel sur CashPlay Music.',
      withdrawableXOF: 48500,
      isVerifiedArtist: true,
    },
  });

  // Supprimer les anciens comptes artistes démo (Floby, Amzy, Smarty) s'ils existent encore
  const legacyArtists = await prisma.user.findMany({
    where: { email: { in: legacyArtistEmails } },
    include: { artistProfile: true },
  });
  for (const oldUser of legacyArtists) {
    if (oldUser.artistProfile) {
      await prisma.release.updateMany({
        where: { artistId: oldUser.artistProfile.id },
        data: { artistId: jodalaProfile.id },
      });
      await prisma.track.updateMany({
        where: { artistId: oldUser.artistProfile.id },
        data: { artistId: jodalaProfile.id },
      });
      await prisma.payout.updateMany({
        where: { artistId: oldUser.artistProfile.id },
        data: { artistId: jodalaProfile.id },
      });
    }
    await prisma.user.delete({ where: { id: oldUser.id } }).catch(() => null);
  }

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
      withdrawableXOF: 80000,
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

  // 3. Catalogue & Préventes (si aucune sortie n'existe encore)
  const existingReleasesCount = await prisma.release.count();
  if (existingReleasesCount === 0) {
    const in6Days = new Date(Date.now() + 6 * 24 * 3600 * 1000);
    const in11Days = new Date(Date.now() + 11 * 24 * 3600 * 1000);
    const in4Days = new Date(Date.now() + 4 * 24 * 3600 * 1000);

    const relPre1 = await prisma.release.create({
      data: {
        title: 'Burkina Faso N°1',
        type: ReleaseType.SINGLE,
        genre: 'Afro-Rap',
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        description: 'Exclusivité en prévente J-6 avant sortie officielle sur les plateformes.',
        artistId: jodalaProfile.id,
        labelId: labelProfile.id,
        isGlobalDistribution: true,
        isDistributionPaid: true,
        distributionFeeXOF: 2600,
        status: ReleaseStatus.APPROVED,
        dspStatus: DspDeliveryStatus.LIVE_DSPS,
        upc: '6198100000011',
        isPreOrder: true,
        preOrderStartDate: new Date(),
        officialReleaseDate: in6Days,
      },
    });

    const trackPre1 = await prisma.track.create({
      data: {
        releaseId: relPre1.id,
        artistId: jodalaProfile.id,
        title: 'Burkina Faso N°1',
        durationSeconds: 215,
        trackNumber: 1,
        priceXOF: 500,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        isPreOrder: true,
        streamCount: 4120,
        saleCount: 64,
      },
    });

    const relPre2 = await prisma.release.create({
      data: {
        title: 'Yam Wêmdé (Nouvel Album)',
        type: ReleaseType.ALBUM,
        genre: 'Hip-Hop Africain',
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        description: 'Album événement en prévente J-11.',
        artistId: jodalaProfile.id,
        labelId: labelProfile.id,
        isGlobalDistribution: true,
        isDistributionPaid: true,
        distributionFeeXOF: 9100,
        status: ReleaseStatus.APPROVED,
        dspStatus: DspDeliveryStatus.IN_PROGRESS,
        upc: '6198100000028',
        isPreOrder: true,
        preOrderStartDate: new Date(),
        officialReleaseDate: in11Days,
      },
    });

    await prisma.track.create({
      data: {
        releaseId: relPre2.id,
        artistId: jodalaProfile.id,
        title: 'Yam Wêmdé',
        durationSeconds: 240,
        trackNumber: 1,
        priceXOF: 1000,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        isPreOrder: true,
        streamCount: 3290,
        saleCount: 48,
      },
    });

    const relPre3 = await prisma.release.create({
      data: {
        title: 'Kuma (Parole Sacrée)',
        type: ReleaseType.SINGLE,
        genre: 'Mandingue',
        coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        description: 'Fusion mandingue acoustique en prévente J-4.',
        artistId: jodalaProfile.id,
        isGlobalDistribution: false,
        isDistributionPaid: true,
        distributionFeeXOF: 2000,
        status: ReleaseStatus.APPROVED,
        isPreOrder: true,
        preOrderStartDate: new Date(),
        officialReleaseDate: in4Days,
      },
    });

    await prisma.track.create({
      data: {
        releaseId: relPre3.id,
        artistId: jodalaProfile.id,
        title: 'Kuma (Parole Sacrée)',
        durationSeconds: 205,
        trackNumber: 1,
        priceXOF: 300,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        isPreOrder: true,
        streamCount: 1980,
        saleCount: 31,
      },
    });

    const relCat1 = await prisma.release.create({
      data: {
        title: 'Dounia',
        type: ReleaseType.SINGLE,
        genre: 'Afrobeats',
        coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
        artistId: jodalaProfile.id,
        isGlobalDistribution: true,
        isDistributionPaid: true,
        distributionFeeXOF: 2600,
        status: ReleaseStatus.APPROVED,
        dspStatus: DspDeliveryStatus.LIVE_DSPS,
        upc: '6198100000035',
        isPreOrder: false,
      },
    });

    const trackCat1 = await prisma.track.create({
      data: {
        releaseId: relCat1.id,
        artistId: jodalaProfile.id,
        title: 'Dounia',
        durationSeconds: 195,
        trackNumber: 1,
        priceXOF: 200,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        isPreOrder: false,
        streamCount: 14250,
        saleCount: 118,
      },
    });

    const relCat2 = await prisma.release.create({
      data: {
        title: 'M bi fê',
        type: ReleaseType.EP,
        genre: 'Mandingue',
        coverUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600&auto=format&fit=crop&q=80',
        artistId: jodalaProfile.id,
        isGlobalDistribution: false,
        isDistributionPaid: true,
        distributionFeeXOF: 5000,
        status: ReleaseStatus.APPROVED,
        isPreOrder: false,
      },
    });

    await prisma.track.create({
      data: {
        releaseId: relCat2.id,
        artistId: jodalaProfile.id,
        title: 'M bi fê',
        durationSeconds: 210,
        trackNumber: 1,
        priceXOF: 300,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        isPreOrder: false,
        streamCount: 5400,
        saleCount: 73,
      },
    });

    const relCat3 = await prisma.release.create({
      data: {
        title: 'Révolution Culturelle',
        type: ReleaseType.SINGLE,
        genre: 'Reggae',
        coverUrl: 'https://images.unsplash.com/photo-1445985543469-433ecdd62572?w=600&auto=format&fit=crop&q=80',
        artistId: jodalaProfile.id,
        isGlobalDistribution: true,
        isDistributionPaid: true,
        distributionFeeXOF: 2600,
        status: ReleaseStatus.APPROVED,
        dspStatus: DspDeliveryStatus.LIVE_DSPS,
        upc: '6198100000035',
        isPreOrder: false,
      },
    });

    await prisma.track.create({
      data: {
        releaseId: relCat3.id,
        artistId: jodalaProfile.id,
        title: 'Révolution Culturelle',
        durationSeconds: 228,
        trackNumber: 1,
        priceXOF: 250,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        isPreOrder: false,
        streamCount: 3890,
        saleCount: 52,
      },
    });

    const relCat4 = await prisma.release.create({
      data: {
        title: "Espoir d'Afrique",
        type: ReleaseType.SINGLE,
        genre: 'Traditionnel',
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
        artistId: jodalaProfile.id,
        isGlobalDistribution: false,
        isDistributionPaid: true,
        distributionFeeXOF: 2000,
        status: ReleaseStatus.APPROVED,
        isPreOrder: false,
      },
    });

    await prisma.track.create({
      data: {
        releaseId: relCat4.id,
        artistId: jodalaProfile.id,
        title: "Espoir d'Afrique",
        durationSeconds: 202,
        trackNumber: 1,
        priceXOF: 200,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        isPreOrder: false,
        streamCount: 2740,
        saleCount: 41,
      },
    });

    // Achats & commandes de démo pour l'auditeur et les KPI admin
    await prisma.purchasedTrack.createMany({
      data: [
        { userId: auditorUser.id, trackId: trackPre1.id, pricePaid: 500 },
        { userId: auditorUser.id, trackId: trackCat1.id, pricePaid: 200 },
      ],
      skipDuplicates: true,
    });

    await prisma.order.createMany({
      data: [
        {
          userId: auditorUser.id,
          trackId: trackPre1.id,
          amountXOF: 500,
          paymentMethod: 'ORANGE_MONEY',
          status: PaymentStatus.COMPLETED,
          providerRef: 'SEED-ORD-001',
        },
        {
          userId: auditorUser.id,
          trackId: trackCat1.id,
          amountXOF: 200,
          paymentMethod: 'WAVE',
          status: PaymentStatus.COMPLETED,
          providerRef: 'SEED-ORD-002',
        },
        {
          userId: artistJodalaUser.id,
          releaseId: relCat1.id,
          amountXOF: 2600,
          paymentMethod: 'ORANGE_MONEY',
          status: PaymentStatus.COMPLETED,
          providerRef: 'SEED-ORD-003',
        },
      ],
      skipDuplicates: true,
    });

    // 1 projet en attente de modération pour le Back-Office Admin
    const relPending = await prisma.release.create({
      data: {
        title: 'Ouaga Lumière (Démo)',
        type: ReleaseType.SINGLE,
        genre: 'Afropop',
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        artistId: jodalaProfile.id,
        isGlobalDistribution: true,
        isDistributionPaid: true,
        distributionFeeXOF: 2600,
        status: ReleaseStatus.PENDING_REVIEW,
        dspStatus: DspDeliveryStatus.PENDING_DELIVERY,
        isPreOrder: false,
      },
    });

    await prisma.track.create({
      data: {
        releaseId: relPending.id,
        artistId: jodalaProfile.id,
        title: 'Ouaga Lumière (Démo)',
        durationSeconds: 198,
        trackNumber: 1,
        priceXOF: 300,
        audioMasterUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        audioPreviewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
      },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: adminUser.id,
        action: 'SEED_INITIALIZED',
        targetType: 'SYSTEM',
        targetId: 'cashplay-catalog',
        details: 'Catalogue initial approuvé et 1 sortie en file de modération.',
      },
    });

    // Demandes de retrait initiales pour l'admin et les créateurs
    await prisma.payout.createMany({
      data: [
        {
          amountXOF: 25000,
          artistId: jodalaProfile.id,
          phoneNumber: '+226 70 12 34 56',
          paymentMethod: 'ORANGE_MONEY',
          status: PayoutStatus.PENDING,
        },
        {
          amountXOF: 80000,
          labelId: labelProfile.id,
          phoneNumber: '+226 76 98 76 54',
          paymentMethod: 'WAVE',
          status: PayoutStatus.PENDING,
        },
        {
          amountXOF: 15000,
          artistId: jodalaProfile.id,
          phoneNumber: '+226 60 11 22 33',
          paymentMethod: 'MOOV_MONEY',
          status: PayoutStatus.PAID,
          processedAt: new Date(),
        },
      ],
    });
  }

  // Silence unused warning if adminUser is only created
  void adminUser;
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const userCount = await prisma.user.count();
  if (userCount === 0) {
    console.log('🌱 [CashPlay Music] Base vide détectée — exécution du seed initial...');
    await seedDatabase();
    console.log('✅ [CashPlay Music] Données initiales insérées.');
    return;
  }

  // Assure qu'après ajout de la colonne Release.status sur une DB déjà seedée, les sorties payées restent visibles
  const approvedCount = await prisma.release.count({
    where: { status: ReleaseStatus.APPROVED },
  });
  if (approvedCount === 0) {
    await prisma.release.updateMany({
      where: { isDistributionPaid: true, status: ReleaseStatus.PENDING_REVIEW },
      data: { status: ReleaseStatus.APPROVED },
    });
  }

  // Synchroniser l'artiste de démo unique (Jodala) si les anciens comptes floby/amzy/smarty existent encore
  const legacyCount = await prisma.user.count({
    where: {
      email: {
        in: ['floby@cashplay.africa', 'amzy@cashplay.africa', 'smarty@cashplay.africa'],
      },
    },
  });
  if (legacyCount > 0) {
    await seedDatabase();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('✅ Seed CashPlay Music terminé.');
    })
    .catch((err) => {
      console.error('❌ Erreur lors du seed :', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
