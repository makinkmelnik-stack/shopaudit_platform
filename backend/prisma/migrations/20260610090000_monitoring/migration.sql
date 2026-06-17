-- CreateEnum
CREATE TYPE "MonitorType" AS ENUM ('UPTIME', 'SSL', 'DOMAIN', 'SITEMAP');

-- CreateEnum
CREATE TYPE "MonitorState" AS ENUM ('OK', 'WARNING', 'DOWN', 'UNKNOWN');

-- CreateTable
CREATE TABLE "monitors" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "MonitorType" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "intervalMin" INTEGER NOT NULL DEFAULT 60,
    "lastState" "MonitorState" NOT NULL DEFAULT 'UNKNOWN',
    "lastMessage" TEXT,
    "lastCheckedAt" TIMESTAMP(3),
    "nextRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "monitors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monitor_checks" (
    "id" TEXT NOT NULL,
    "monitorId" TEXT NOT NULL,
    "state" "MonitorState" NOT NULL,
    "message" TEXT NOT NULL,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monitor_checks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "monitors_userId_idx" ON "monitors"("userId");

-- CreateIndex
CREATE INDEX "monitors_enabled_nextRunAt_idx" ON "monitors"("enabled", "nextRunAt");

-- CreateIndex
CREATE UNIQUE INDEX "monitors_storeId_type_key" ON "monitors"("storeId", "type");

-- CreateIndex
CREATE INDEX "monitor_checks_monitorId_createdAt_idx" ON "monitor_checks"("monitorId", "createdAt");

-- AddForeignKey
ALTER TABLE "monitors" ADD CONSTRAINT "monitors_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monitors" ADD CONSTRAINT "monitors_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monitor_checks" ADD CONSTRAINT "monitor_checks_monitorId_fkey" FOREIGN KEY ("monitorId") REFERENCES "monitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
