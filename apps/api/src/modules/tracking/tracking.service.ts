import {
  type CarrierCode,
  type ParcelResponseDto,
  type TrackLookupRequest,
  CarrierCodeSchema,
  sanitizeTrackingNumber,
} from "@mee9/shared";
import { env } from "../../config/env";
import { AppError } from "../../common/errors";
import { detectCarriers } from "../carriers/detector";
import type {
  CarrierProvider,
  ProviderTrackingResult,
} from "../carriers/providers/provider.interface";
import { MockCarrierProvider } from "../carriers/providers/mock.provider";
import { ThailandPostProvider } from "../carriers/providers/thailand-post.provider";
import { Track123Provider } from "../carriers/providers/track123.provider";
import { TrackingRepository } from "./tracking.repository";

const CACHE_TTL_MS = 15 * 60 * 1000;
const FORCE_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;

function toCarrierCode(value: string): CarrierCode {
  const parsed = CarrierCodeSchema.safeParse(value);
  return parsed.success ? parsed.data : "UNKNOWN";
}

function mapParcelToDto(
  parcel: {
    trackingNumber: string;
    carrierCode: string;
    currentStatus: ParcelResponseDto["currentStatus"];
    isDelivered: boolean;
    lastSyncedAt: Date;
    events: Array<{
      id: string;
      status: ParcelResponseDto["currentStatus"];
      description: string;
      location: string | null;
      occurredAt: Date;
    }>;
  },
  fromCache: boolean,
): ParcelResponseDto {
  return {
    trackingNumber: parcel.trackingNumber,
    carrierCode: toCarrierCode(parcel.carrierCode),
    currentStatus: parcel.currentStatus,
    isDelivered: parcel.isDelivered,
    lastSyncedAt: parcel.lastSyncedAt.toISOString(),
    fromCache,
    events: parcel.events.map((event) => ({
      id: event.id,
      status: event.status,
      description: event.description,
      location: event.location,
      occurredAt: event.occurredAt.toISOString(),
    })),
  };
}

export class TrackingService {
  private readonly providers: CarrierProvider[];

  constructor(private readonly repository = new TrackingRepository()) {
    this.providers = env.USE_MOCK_PROVIDERS
      ? [new MockCarrierProvider()]
      : [new ThailandPostProvider(), new Track123Provider()];
  }

  private findProvider(carrier: CarrierCode): CarrierProvider | null {
    return this.providers.find((provider) => provider.supports(carrier)) ?? null;
  }

  private async probeCandidates(
    trackingNumber: string,
    candidates: CarrierCode[],
  ): Promise<ProviderTrackingResult | null> {
    const tasks = candidates.map(async (carrier) => {
      const provider = this.findProvider(carrier);
      if (!provider) return null;
      return provider.fetchTracking(trackingNumber, carrier);
    });

    const settled = await Promise.allSettled(tasks);

    for (const outcome of settled) {
      if (outcome.status === "fulfilled" && outcome.value?.found) {
        return outcome.value;
      }
    }

    return null;
  }

  async lookup(input: TrackLookupRequest): Promise<ParcelResponseDto> {
    const startedAt = Date.now();
    const trackingNumber = sanitizeTrackingNumber(input.trackingNumber);
    const autoDetected = !input.carrierOverride;

    // 1. Check Smart Cache (DB)
    const cached = await this.repository.findByTrackingNumber(trackingNumber);
    if (cached) {
      const ageMs = Date.now() - cached.lastSyncedAt.getTime();
      const deliveredLocked = cached.isDelivered;
      const hasEvents = cached.events.length > 0;
      const isFresh = hasEvents && ageMs < CACHE_TTL_MS && !input.forceRefresh;
      const withinCooldown =
        hasEvents && input.forceRefresh && ageMs < FORCE_REFRESH_COOLDOWN_MS;
      const overrideMatches =
        !input.carrierOverride ||
        cached.carrierCode === input.carrierOverride;

      if (overrideMatches && (deliveredLocked || isFresh || withinCooldown)) {
        void this.repository.recordLookupLog({
          trackingNumber,
          carrierCode: toCarrierCode(cached.carrierCode),
          fromCache: true,
          autoDetected,
          responseTimeMs: Date.now() - startedAt,
          statusCode: 200,
          isError: false,
          providerName: "CACHE",
        });

        return mapParcelToDto(cached, true);
      }
    }

    // 2. Carrier Detection
    const candidates: CarrierCode[] = input.carrierOverride
      ? [input.carrierOverride]
      : detectCarriers(trackingNumber);

    if (candidates.length === 0) {
      void this.repository.recordLookupLog({
        trackingNumber,
        carrierCode: "UNKNOWN",
        fromCache: false,
        autoDetected,
        responseTimeMs: Date.now() - startedAt,
        statusCode: 404,
        isError: true,
        providerName: "NONE",
      });

      throw new AppError(
        "ไม่สามารถระบุขนส่งจากเลขพัสดุนี้ได้ กรุณาเลือกขนส่งด้วยตนเอง",
        404,
        "NOT_FOUND",
        { candidates: [] },
      );
    }

    // 3. Parallel Probing
    const liveResult = await this.probeCandidates(trackingNumber, candidates);

    if (!liveResult) {
      const probedProvider =
        this.findProvider(candidates[0] ?? "UNKNOWN")?.name ?? "NONE";

      void this.repository.recordLookupLog({
        trackingNumber,
        carrierCode: candidates[0] ?? "UNKNOWN",
        fromCache: false,
        autoDetected,
        responseTimeMs: Date.now() - startedAt,
        statusCode: 404,
        isError: true,
        providerName: probedProvider,
      });

      throw new AppError(
        "ไม่พบข้อมูลพัสดุจากขนส่งที่ตรวจจับได้ กรุณาเลือกขนส่งด้วยตนเอง",
        404,
        "NOT_FOUND",
        { candidates },
      );
    }

    // 4. Upsert into DB + record telemetry
    const saved = await this.repository.upsertParcelWithEvents({
      trackingNumber,
      carrierCode: liveResult.carrierCode,
      currentStatus: liveResult.currentStatus,
      isDelivered: liveResult.isDelivered,
      rawPayload: liveResult.rawPayload,
      events: liveResult.events,
    });

    void this.repository.recordLookupLog({
      trackingNumber,
      carrierCode: liveResult.carrierCode,
      fromCache: false,
      autoDetected,
      responseTimeMs: Date.now() - startedAt,
      statusCode: 200,
      isError: false,
      providerName: liveResult.providerName,
    });

    void this.repository.incrementProviderQuota(liveResult.providerName);

    return mapParcelToDto(saved, false);
  }
}
