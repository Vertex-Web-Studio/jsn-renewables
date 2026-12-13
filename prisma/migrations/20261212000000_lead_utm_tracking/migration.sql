-- AlterTable
ALTER TABLE "Lead"
ADD COLUMN "utmSource" TEXT,
ADD COLUMN "utmMedium" TEXT,
ADD COLUMN "utmCampaign" TEXT,
ADD COLUMN "utmTerm" TEXT,
ADD COLUMN "utmContent" TEXT,
ADD COLUMN "gclid" TEXT,
ADD COLUMN "fbclid" TEXT,
ADD COLUMN "landingPage" TEXT;
