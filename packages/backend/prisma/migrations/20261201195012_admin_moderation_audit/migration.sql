-- CreateEnum
CREATE TYPE "ReleaseStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "DspDeliveryStatus" AS ENUM ('NOT_APPLICABLE', 'PENDING_DELIVERY', 'IN_PROGRESS', 'LIVE_DSPS');

-- AlterTable
ALTER TABLE "Release" ADD COLUMN     "dspStatus" "DspDeliveryStatus" NOT NULL DEFAULT 'NOT_APPLICABLE',
ADD COLUMN     "moderationNote" TEXT,
ADD COLUMN     "status" "ReleaseStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
ADD COLUMN     "upc" TEXT;

-- AlterTable
ALTER TABLE "Track" ADD COLUMN     "isrc" TEXT;

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "details" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");
