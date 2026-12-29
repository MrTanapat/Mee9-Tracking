-- CreateEnum
CREATE TYPE "ParcelStatus" AS ENUM ('INFO_RECEIVED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'EXCEPTION', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN', 'SUPPORT', 'VIEWER');

-- CreateTable
CREATE TABLE "Parcel" (
    "id" TEXT NOT NULL,
    "trackingNumber" TEXT NOT NULL,
    "carrierCode" TEXT NOT NULL,
    "currentStatus" "ParcelStatus" NOT NULL DEFAULT 'UNKNOWN',
    "isDelivered" BOOLEAN NOT NULL DEFAULT false,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Parcel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackingEvent" (
    "id" TEXT NOT NULL,
    "parcelId" TEXT NOT NULL,
    "status" "ParcelStatus" NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LookupLog" (
    "id" TEXT NOT NULL,
    "trackingNumber" TEXT NOT NULL,
    "carrierCode" TEXT NOT NULL,
    "fromCache" BOOLEAN NOT NULL DEFAULT false,
    "autoDetected" BOOLEAN NOT NULL DEFAULT true,
    "responseTimeMs" INTEGER NOT NULL DEFAULT 0,
    "statusCode" INTEGER NOT NULL DEFAULT 200,
    "isError" BOOLEAN NOT NULL DEFAULT false,
    "providerName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LookupLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderQuota" (
    "id" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "monthlyLimit" INTEGER NOT NULL DEFAULT 1000,
    "monthlyUsed" INTEGER NOT NULL DEFAULT 0,
    "periodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderQuota_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Parcel_trackingNumber_key" ON "Parcel"("trackingNumber");

-- CreateIndex
CREATE INDEX "Parcel_trackingNumber_idx" ON "Parcel"("trackingNumber");

-- CreateIndex
CREATE INDEX "Parcel_carrierCode_idx" ON "Parcel"("carrierCode");

-- CreateIndex
CREATE INDEX "Parcel_currentStatus_idx" ON "Parcel"("currentStatus");

-- CreateIndex
CREATE INDEX "Parcel_lastSyncedAt_idx" ON "Parcel"("lastSyncedAt" DESC);

-- CreateIndex
CREATE INDEX "TrackingEvent_parcelId_occurredAt_idx" ON "TrackingEvent"("parcelId", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "LookupLog_createdAt_idx" ON "LookupLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "LookupLog_carrierCode_createdAt_idx" ON "LookupLog"("carrierCode", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "LookupLog_fromCache_createdAt_idx" ON "LookupLog"("fromCache", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ProviderQuota_providerName_key" ON "ProviderQuota"("providerName");

-- AddForeignKey
ALTER TABLE "TrackingEvent" ADD CONSTRAINT "TrackingEvent_parcelId_fkey" FOREIGN KEY ("parcelId") REFERENCES "Parcel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
