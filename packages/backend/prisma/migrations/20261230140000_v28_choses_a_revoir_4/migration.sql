-- AlterEnum
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'ALLOMUSIC' AND enumtypid = '"UserRole"'::regtype) THEN
    ALTER TYPE "UserRole" ADD VALUE 'ALLOMUSIC';
  END IF;
END $$;

-- AlterTable User
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isSuspended" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable Release
ALTER TABLE "Release" ADD COLUMN IF NOT EXISTS "isAlloMusicDistribution" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Release" ADD COLUMN IF NOT EXISTS "alloMusicFeeXOF" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Release" ADD COLUMN IF NOT EXISTS "priceXOF" INTEGER NOT NULL DEFAULT 0;

-- AlterTable Order
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "buyReleaseId" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "audioAdId" TEXT;

-- AlterTable TrackStreamLog
ALTER TABLE "TrackStreamLog" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "TrackStreamLog" ADD COLUMN IF NOT EXISTS "country" TEXT;

-- AlterTable AdBanner
ALTER TABLE "AdBanner" ADD COLUMN IF NOT EXISTS "refundedXOF" INTEGER NOT NULL DEFAULT 0;

-- CreateTable PurchasedRelease
CREATE TABLE IF NOT EXISTS "PurchasedRelease" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "releaseId" TEXT NOT NULL,
    "pricePaid" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PurchasedRelease_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PurchasedRelease_userId_releaseId_key" ON "PurchasedRelease"("userId", "releaseId");

-- CreateTable AlloMusicAccount
CREATE TABLE IF NOT EXISTS "AlloMusicAccount" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "withdrawableXOF" INTEGER NOT NULL DEFAULT 0,
    "totalEarnedXOF" INTEGER NOT NULL DEFAULT 0,
    "totalWithdrawnXOF" INTEGER NOT NULL DEFAULT 0,
    "isServiceSuspended" BOOLEAN NOT NULL DEFAULT false,
    "isAccountSuspended" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AlloMusicAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable AlloMusicRequest
CREATE TABLE IF NOT EXISTS "AlloMusicRequest" (
    "id" TEXT NOT NULL,
    "releaseId" TEXT NOT NULL,
    "artistId" TEXT,
    "submitterUserId" TEXT NOT NULL,
    "tracksCount" INTEGER NOT NULL DEFAULT 1,
    "totalFeeXOF" INTEGER NOT NULL,
    "platformShareXOF" INTEGER NOT NULL,
    "alloMusicShareXOF" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "validationMessage" TEXT,
    "validatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AlloMusicRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AlloMusicRequest_status_createdAt_idx" ON "AlloMusicRequest"("status", "createdAt");

-- CreateTable AlloMusicPayout
CREATE TABLE IF NOT EXISTS "AlloMusicPayout" (
    "id" TEXT NOT NULL,
    "amountXOF" INTEGER NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AlloMusicPayout_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AlloMusicPayout_status_idx" ON "AlloMusicPayout"("status");

-- CreateTable AudioAd
CREATE TABLE IF NOT EXISTS "AudioAd" (
    "id" TEXT NOT NULL,
    "ownerUserId" TEXT,
    "trackId" TEXT,
    "title" TEXT NOT NULL,
    "genre" TEXT,
    "audioUrl" TEXT NOT NULL,
    "isAdminSpot" BOOLEAN NOT NULL DEFAULT false,
    "weeksCount" INTEGER NOT NULL DEFAULT 1,
    "amountXOF" INTEGER NOT NULL DEFAULT 0,
    "refundedXOF" INTEGER NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "listenCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AudioAd_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AudioAd_isActive_status_idx" ON "AudioAd"("isActive", "status");

-- CreateTable MusicGenre
CREATE TABLE IF NOT EXISTS "MusicGenre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MusicGenre_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MusicGenre_name_key" ON "MusicGenre"("name");

-- CreateTable PartnerLogo
CREATE TABLE IF NOT EXISTS "PartnerLogo" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PartnerLogo_pkey" PRIMARY KEY ("id")
);

-- Foreign Keys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchasedRelease_userId_fkey') THEN
        ALTER TABLE "PurchasedRelease" ADD CONSTRAINT "PurchasedRelease_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchasedRelease_releaseId_fkey') THEN
        ALTER TABLE "PurchasedRelease" ADD CONSTRAINT "PurchasedRelease_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "Release"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Order_buyReleaseId_fkey') THEN
        ALTER TABLE "Order" ADD CONSTRAINT "Order_buyReleaseId_fkey" FOREIGN KEY ("buyReleaseId") REFERENCES "Release"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Order_audioAdId_fkey') THEN
        ALTER TABLE "Order" ADD CONSTRAINT "Order_audioAdId_fkey" FOREIGN KEY ("audioAdId") REFERENCES "AudioAd"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AlloMusicRequest_releaseId_fkey') THEN
        ALTER TABLE "AlloMusicRequest" ADD CONSTRAINT "AlloMusicRequest_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "Release"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AudioAd_ownerUserId_fkey') THEN
        ALTER TABLE "AudioAd" ADD CONSTRAINT "AudioAd_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AudioAd_trackId_fkey') THEN
        ALTER TABLE "AudioAd" ADD CONSTRAINT "AudioAd_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
