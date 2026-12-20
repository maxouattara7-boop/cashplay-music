-- AlterTable Order
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "playlistId" TEXT;

-- CreateTable Playlist
CREATE TABLE IF NOT EXISTS "Playlist" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "genre" TEXT,
  "coverUrl" TEXT NOT NULL,
  "priceXOF" INTEGER NOT NULL DEFAULT 5000,
  "isAuto" BOOLEAN NOT NULL DEFAULT false,
  "isSpecial" BOOLEAN NOT NULL DEFAULT false,
  "isHidden" BOOLEAN NOT NULL DEFAULT false,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Playlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable PlaylistTrack
CREATE TABLE IF NOT EXISTS "PlaylistTrack" (
  "id" TEXT NOT NULL,
  "playlistId" TEXT NOT NULL,
  "trackId" TEXT NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PlaylistTrack_pkey" PRIMARY KEY ("id")
);

-- CreateTable PlaylistPurchase
CREATE TABLE IF NOT EXISTS "PlaylistPurchase" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "playlistId" TEXT NOT NULL,
  "amountXOF" INTEGER NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PlaylistPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable UserSuggestion
CREATE TABLE IF NOT EXISTS "UserSuggestion" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserSuggestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable PlatformCurrencyConfig
CREATE TABLE IF NOT EXISTS "PlatformCurrencyConfig" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "code" TEXT NOT NULL DEFAULT 'XOF',
  "symbol" TEXT NOT NULL DEFAULT 'F CFA',
  "ratePerEuro" DOUBLE PRECISION NOT NULL DEFAULT 655.957,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PlatformCurrencyConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Playlist_isHidden_isFeatured_idx" ON "Playlist"("isHidden", "isFeatured");
CREATE UNIQUE INDEX IF NOT EXISTS "PlaylistTrack_playlistId_trackId_key" ON "PlaylistTrack"("playlistId", "trackId");
CREATE INDEX IF NOT EXISTS "PlaylistPurchase_userId_playlistId_expiresAt_idx" ON "PlaylistPurchase"("userId", "playlistId", "expiresAt");
CREATE INDEX IF NOT EXISTS "UserSuggestion_createdAt_idx" ON "UserSuggestion"("createdAt");

-- AddForeignKey
ALTER TABLE "Order"
  ADD CONSTRAINT "Order_playlistId_fkey"
  FOREIGN KEY ("playlistId") REFERENCES "Playlist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PlaylistTrack"
  ADD CONSTRAINT "PlaylistTrack_playlistId_fkey"
  FOREIGN KEY ("playlistId") REFERENCES "Playlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PlaylistTrack"
  ADD CONSTRAINT "PlaylistTrack_trackId_fkey"
  FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PlaylistPurchase"
  ADD CONSTRAINT "PlaylistPurchase_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PlaylistPurchase"
  ADD CONSTRAINT "PlaylistPurchase_playlistId_fkey"
  FOREIGN KEY ("playlistId") REFERENCES "Playlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserSuggestion"
  ADD CONSTRAINT "UserSuggestion_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
