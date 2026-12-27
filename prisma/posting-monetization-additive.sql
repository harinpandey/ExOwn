-- Apply through the direct database connection before EXOWN_POSTING_FEES_ENABLED=1.
BEGIN;
ALTER TABLE "Ad" ADD COLUMN IF NOT EXISTS "target" TEXT;
CREATE TABLE IF NOT EXISTS "ListingPublication" ("id" TEXT PRIMARY KEY,"userId" TEXT NOT NULL,"productId" TEXT NOT NULL UNIQUE,"creditId" TEXT UNIQUE,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "ListingPublication_userId_createdAt_idx" ON "ListingPublication"("userId","createdAt");
CREATE TABLE IF NOT EXISTS "PostingPurchase" ("id" TEXT PRIMARY KEY,"userId" TEXT NOT NULL,"kind" TEXT NOT NULL,"orderId" TEXT NOT NULL UNIQUE,"requestId" TEXT UNIQUE,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "PostingPurchase_userId_kind_createdAt_idx" ON "PostingPurchase"("userId","kind","createdAt");
CREATE TABLE IF NOT EXISTS "SponsorRequest" ("id" TEXT PRIMARY KEY,"userId" TEXT NOT NULL,"title" TEXT NOT NULL,"sponsorName" TEXT NOT NULL,"imageUrl" TEXT NOT NULL,"linkUrl" TEXT NOT NULL,"placement" "AdPlacement" NOT NULL,"target" TEXT,"amount" INTEGER NOT NULL,"status" TEXT NOT NULL DEFAULT 'REQUESTED',"adId" TEXT UNIQUE,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL);
CREATE INDEX IF NOT EXISTS "SponsorRequest_userId_createdAt_idx" ON "SponsorRequest"("userId","createdAt");
CREATE INDEX IF NOT EXISTS "SponsorRequest_status_createdAt_idx" ON "SponsorRequest"("status","createdAt");
COMMIT;
