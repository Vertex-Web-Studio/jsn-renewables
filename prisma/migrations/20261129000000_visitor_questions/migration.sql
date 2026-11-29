-- Create VisitorQuestion table for storing all visitor-asked FAQ/Ask-Box questions
CREATE TABLE IF NOT EXISTS "VisitorQuestion" (
  "id" SERIAL NOT NULL,
  "question" TEXT NOT NULL,
  "normalizedTopic" TEXT NOT NULL,
  "matchedKeywords" TEXT NOT NULL DEFAULT '',
  "isSupported" BOOLEAN NOT NULL DEFAULT true,
  "answerGiven" TEXT NOT NULL,
  "ipAddress" TEXT,
  "geoCity" TEXT NOT NULL DEFAULT 'Unknown',
  "geoRegion" TEXT NOT NULL DEFAULT 'Unknown',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VisitorQuestion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VisitorQuestion_isSupported_createdAt_idx" ON "VisitorQuestion"("isSupported", "createdAt");
CREATE INDEX IF NOT EXISTS "VisitorQuestion_normalizedTopic_idx" ON "VisitorQuestion"("normalizedTopic");
CREATE INDEX IF NOT EXISTS "VisitorQuestion_createdAt_idx" ON "VisitorQuestion"("createdAt");
