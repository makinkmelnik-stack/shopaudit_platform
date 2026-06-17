-- AlterTable: public share token on audits (white-label reports)
ALTER TABLE "audits" ADD COLUMN "shareToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "audits_shareToken_key" ON "audits"("shareToken");

-- CreateTable: brand profile (one per user, Premium)
CREATE TABLE "branding" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "brandName" TEXT NOT NULL,
    "logoUrl" TEXT,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "branding_userId_key" ON "branding"("userId");

-- AddForeignKey
ALTER TABLE "branding" ADD CONSTRAINT "branding_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
