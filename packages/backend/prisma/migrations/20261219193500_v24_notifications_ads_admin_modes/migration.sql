-- CreateEnum
CREATE TYPE "ReleasePaymentMode" AS ENUM ('STANDARD', 'COMPTANT', 'DIFFERE', 'OFFERT');

-- AlterTable Release
ALTER TABLE "Release"
  ADD COLUMN IF NOT EXISTS "paymentMode" "ReleasePaymentMode" NOT NULL DEFAULT 'STANDARD',
  ADD COLUMN IF NOT EXISTS "adminSettledAt" TIMESTAMP(3);

-- AlterTable Order
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "adBannerId" TEXT;

-- AlterTable AdBanner
ALTER TABLE "AdBanner"
  ADD COLUMN IF NOT EXISTS "ownerUserId" TEXT,
  ADD COLUMN IF NOT EXISTS "daysCount" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "amountXOF" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "endDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "isPaid" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isApproved" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS "viewCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable Notification
CREATE TABLE IF NOT EXISTS "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'SYSTEM',
  "linkUrl" TEXT,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AdBanner_ownerUserId_idx" ON "AdBanner"("ownerUserId");
CREATE INDEX IF NOT EXISTS "AdBanner_isActive_isApproved_idx" ON "AdBanner"("isActive", "isApproved");
CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "Order"
  ADD CONSTRAINT "Order_adBannerId_fkey"
  FOREIGN KEY ("adBannerId") REFERENCES "AdBanner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AdBanner"
  ADD CONSTRAINT "AdBanner_ownerUserId_fkey"
  FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
