-- Add UNDER_CONSTRUCTION to ProjectStatus enum and commissioningDate to Project
ALTER TYPE "ProjectStatus" ADD VALUE IF NOT EXISTS 'UNDER_CONSTRUCTION';
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "commissioningDate" TIMESTAMP(3);
