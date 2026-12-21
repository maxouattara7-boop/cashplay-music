-- AlterTable
ALTER TABLE "Playlist" ALTER COLUMN "priceXOF" SET DEFAULT 2000;

-- Update existing playlists priced above 2000 F CFA to 2000 F CFA
UPDATE "Playlist" SET "priceXOF" = 2000 WHERE "priceXOF" > 2000;
