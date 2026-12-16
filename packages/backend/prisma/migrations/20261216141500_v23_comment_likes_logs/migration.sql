-- CreateTable
CREATE TABLE "TrackCommentLike" (
    "id" TEXT NOT NULL,
    "commentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackCommentLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackStreamLog" (
    "id" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "artistId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackStreamLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BoostLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BoostLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackComment_parentId_idx" ON "TrackComment"("parentId");

-- CreateIndex
CREATE INDEX "TrackCommentLike_commentId_idx" ON "TrackCommentLike"("commentId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackCommentLike_commentId_userId_key" ON "TrackCommentLike"("commentId", "userId");

-- CreateIndex
CREATE INDEX "TrackStreamLog_createdAt_idx" ON "TrackStreamLog"("createdAt");

-- CreateIndex
CREATE INDEX "TrackStreamLog_artistId_createdAt_idx" ON "TrackStreamLog"("artistId", "createdAt");

-- CreateIndex
CREATE INDEX "BoostLog_createdAt_idx" ON "BoostLog"("createdAt");

-- CreateIndex
CREATE INDEX "BoostLog_userId_createdAt_idx" ON "BoostLog"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "TrackComment" ADD CONSTRAINT "TrackComment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "TrackComment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackCommentLike" ADD CONSTRAINT "TrackCommentLike_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "TrackComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackCommentLike" ADD CONSTRAINT "TrackCommentLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackStreamLog" ADD CONSTRAINT "TrackStreamLog_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BoostLog" ADD CONSTRAINT "BoostLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
