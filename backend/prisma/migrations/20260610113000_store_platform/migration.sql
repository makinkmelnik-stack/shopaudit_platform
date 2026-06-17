-- CreateEnum
CREATE TYPE "StorePlatform" AS ENUM ('NONE', 'SHOPIFY', 'WOOCOMMERCE');

-- AlterEnum: new audit mode for platform-API product discovery
ALTER TYPE "AuditMode" ADD VALUE 'PLATFORM';

-- AlterTable
ALTER TABLE "stores"
    ADD COLUMN "platform" "StorePlatform" NOT NULL DEFAULT 'NONE',
    ADD COLUMN "platformKey" TEXT,
    ADD COLUMN "platformSecret" TEXT;
