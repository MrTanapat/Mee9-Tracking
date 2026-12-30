import type { Prisma } from "@prisma/client";
import type { CarrierCode, ParcelStatus } from "@mee9/shared";
import { prisma } from "../../common/prisma";
import type { ProviderTrackingEvent } from "../carriers/providers/provider.interface";

export class TrackingRepository {
  async findByTrackingNumber(trackingNumber: string) {
    return prisma.parcel.findUnique({
      where: { trackingNumber },
      include: {
        events: {
          orderBy: { occurredAt: "desc" },
        },
      },
    });
  }

  async upsertParcelWithEvents(data: {
    trackingNumber: string;
    carrierCode: CarrierCode;
    currentStatus: ParcelStatus;
    isDelivered: boolean;
    rawPayload: unknown;
    events: ProviderTrackingEvent[];
  }) {
    const now = new Date();
    const jsonPayload =
      data.rawPayload === undefined
        ? undefined
        : (data.rawPayload as Prisma.InputJsonValue);

    return prisma.$transaction(async (tx) => {
      const parcel = await tx.parcel.upsert({
        where: { trackingNumber: data.trackingNumber },
        update: {
          carrierCode: data.carrierCode,
          currentStatus: data.currentStatus,
          isDelivered: data.isDelivered,
          lastSyncedAt: now,
          rawPayload: jsonPayload,
        },
        create: {
          trackingNumber: data.trackingNumber,
          carrierCode: data.carrierCode,
          currentStatus: data.currentStatus,
          isDelivered: data.isDelivered,
          lastSyncedAt: now,
          rawPayload: jsonPayload,
        },
      });

      await tx.trackingEvent.deleteMany({
        where: { parcelId: parcel.id },
      });

      if (data.events.length > 0) {
        await tx.trackingEvent.createMany({
          data: data.events.map((event) => ({
            parcelId: parcel.id,
            status: event.status,
            description: event.description,
            location: event.location ?? null,
            occurredAt: event.occurredAt,
          })),
        });
      }

      return tx.parcel.findUniqueOrThrow({
        where: { id: parcel.id },
        include: {
          events: {
            orderBy: { occurredAt: "desc" },
          },
        },
      });
    });
  }

  async recordLookupLog(entry: {
    trackingNumber: string;
    carrierCode: CarrierCode;
    fromCache: boolean;
    autoDetected: boolean;
    responseTimeMs: number;
    statusCode: number;
    isError: boolean;
    providerName: string;
  }) {
    try {
      await prisma.lookupLog.create({ data: entry });
    } catch (err) {
      // Telemetry failure must never break parcel lookup
      console.error("Failed to record LookupLog:", err);
    }
  }

  async incrementProviderQuota(providerName: string) {
    if (providerName === "MOCK" || providerName === "CACHE" || providerName === "NONE") {
      return;
    }

    const quotaKey =
      providerName === "THAILAND_POST" ? "THAILAND_POST" : "TRACK123";
    const defaultLimit = quotaKey === "THAILAND_POST" ? 1000 : 50;

    try {
      await prisma.providerQuota.upsert({
        where: { providerName: quotaKey },
        update: { monthlyUsed: { increment: 1 } },
        create: {
          providerName: quotaKey,
          monthlyLimit: defaultLimit,
          monthlyUsed: 1,
        },
      });
    } catch (err) {
      console.error("Failed to increment ProviderQuota:", err);
    }
  }
}
