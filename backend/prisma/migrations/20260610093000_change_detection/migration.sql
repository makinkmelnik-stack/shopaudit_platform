-- AlterTable: change-detection fields on audits (Phase 3)
ALTER TABLE "audits"
    ADD COLUMN "changesCount" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "signals" JSONB,
    ADD COLUMN "changes" JSONB;
