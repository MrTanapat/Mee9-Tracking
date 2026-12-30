import type { CarrierCode } from "@mee9/shared";
import { env } from "../../../config/env";
import { isDeliveredStatus, normalizeGenericStatus } from "../normalizer";
import type {
  CarrierProvider,
  ProviderTrackingEvent,
  ProviderTrackingResult,
} from "./provider.interface";

const IMPORT_URL =
  "https://api.track123.com/gateway/open-api/tk/v2.1/track/import";
const QUERY_URL =
  "https://api.track123.com/gateway/open-api/tk/v2.1/track/query";
const REQUEST_TIMEOUT_MS = 5000;

// Exact courier codes verified from GET /gateway/open-api/tk/v2/courier/list
const TRACK123_COURIER_MAP: Partial<Record<CarrierCode, string>> = {
  THAILAND_POST: "thailand-post",
  FLASH: "flashexpress",
  SPX: "shopee-xpress-th",
  JNT: "jtexpressth",
  KEX: "kerryexpressth",
};

interface Track123Event {
  eventTime?: string;
  eventTimeZeroUTC?: string;
  eventDetail?: string;
  address?: string;
  transitSubStatus?: string;
}

interface Track123Item {
  trackNo?: string;
  courierCode?: string;
  transitStatus?: string;
  localLogisticsInfo?: {
    courierCode?: string;
    trackingDetails?: Track123Event[];
  };
}

interface Track123QueryResponse {
  code?: string;
  msg?: string;
  data?: {
    accepted?: {
      content?: Track123Item[];
    };
  };
}

interface Track123ImportResponse {
  code?: string;
  msg?: string;
  data?: {
    accepted?: Array<{ trackNo?: string; courierCode?: string }>;
    rejected?: Array<{ trackNo?: string; error?: { msg?: string } }>;
  };
}

function cleanEventDetail(raw: string | undefined): string {
  if (!raw) return "อัปเดตสถานะพัสดุ";
  // Track123 Flash Express events often start with "ARRIVAL_WAREHOUSE_SCAN,"
  const stripped = raw.replace(/^[A-Z0-9_]+,\s*/, "").trim();
  return stripped || raw;
}

export class Track123Provider implements CarrierProvider {
  public readonly name = "TRACK123";

  supports(carrier: CarrierCode): boolean {
    return (
      Boolean(env.AGGREGATOR_API_KEY) &&
      carrier !== "UNKNOWN" &&
      Boolean(TRACK123_COURIER_MAP[carrier])
    );
  }

  private headers(): HeadersInit {
    return {
      "Track123-Api-Secret": env.AGGREGATOR_API_KEY ?? "",
      accept: "application/json",
      "content-type": "application/json",
    };
  }

  private async queryTracking(
    trackingNumber: string,
  ): Promise<Track123QueryResponse> {
    const res = await fetch(QUERY_URL, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ trackNos: [trackingNumber] }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Track123 query failed with status ${res.status}`);
    }

    return (await res.json()) as Track123QueryResponse;
  }

  private async registerTracking(
    trackingNumber: string,
    carrier: CarrierCode,
  ): Promise<boolean> {
    const courierCode = TRACK123_COURIER_MAP[carrier];
    const res = await fetch(IMPORT_URL, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify([
        {
          trackNo: trackingNumber,
          ...(courierCode ? { courierCode } : {}),
        },
      ]),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Track123 import failed with status ${res.status}`);
    }

    const json = (await res.json()) as Track123ImportResponse;
    const accepted = json.data?.accepted ?? [];
    if (accepted.length > 0) return true;

    const rejectedReason = json.data?.rejected?.[0]?.error?.msg;
    if (rejectedReason) {
      console.warn(
        `Track123 import rejected ${trackingNumber} (${courierCode}): ${rejectedReason}`,
      );
    }
    return false;
  }

  async fetchTracking(
    trackingNumber: string,
    carrier: CarrierCode,
  ): Promise<ProviderTrackingResult | null> {
    if (!this.supports(carrier)) return null;

    const target = trackingNumber.toUpperCase();
    const expectedCourier = TRACK123_COURIER_MAP[carrier];

    // IMPORTANT: Match BOTH trackNo AND localLogisticsInfo.courierCode
    // because collision-zone numbers (e.g., TH...) can have multiple entries in Track123!
    const findItem = (resp: Track123QueryResponse) => {
      const entries = resp.data?.accepted?.content ?? [];
      return entries.find((entry) => {
        if (entry.trackNo?.toUpperCase() !== target) return false;
        const entryCourier =
          entry.localLogisticsInfo?.courierCode ?? entry.courierCode;
        return entryCourier === expectedCourier;
      });
    };

    // 1. Try querying first (saves quota if already imported)
    let payload = await this.queryTracking(trackingNumber);
    let item = findItem(payload);

    // 2. If not imported yet for THIS courier, register & poll briefly
    if (!item) {
      const registered = await this.registerTracking(trackingNumber, carrier);
      if (!registered) {
        return null;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        payload = await this.queryTracking(trackingNumber);
        item = findItem(payload);
        if (
          item &&
          ((item.localLogisticsInfo?.trackingDetails?.length ?? 0) > 0 ||
            (item.transitStatus &&
              item.transitStatus !== "NO_RECORD" &&
              item.transitStatus !== "INIT"))
        ) {
          break;
        }
      }
    }

    if (!item) {
      return null;
    }

    const rawDetails = item.localLogisticsInfo?.trackingDetails ?? [];

    // Do NOT treat a NO_RECORD entry with zero events as a successful match —
    // let the sibling candidate in parallel probing win instead!
    if (
      rawDetails.length === 0 &&
      (!item.transitStatus || item.transitStatus === "NO_RECORD")
    ) {
      return null;
    }

    const events: ProviderTrackingEvent[] = rawDetails
      .map((detail) => ({
        status: normalizeGenericStatus(
          detail.transitSubStatus ?? item.transitStatus,
        ),
        description: cleanEventDetail(detail.eventDetail),
        location: detail.address || null,
        occurredAt: detail.eventTimeZeroUTC
          ? new Date(detail.eventTimeZeroUTC)
          : detail.eventTime
            ? new Date(detail.eventTime)
            : new Date(),
      }))
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());

    const currentStatus =
      normalizeGenericStatus(item.transitStatus) !== "UNKNOWN"
        ? normalizeGenericStatus(item.transitStatus)
        : (events[0]?.status ?? "INFO_RECEIVED");

    return {
      found: true,
      carrierCode: carrier,
      providerName: this.name,
      currentStatus,
      isDelivered: isDeliveredStatus(currentStatus),
      events,
      rawPayload: payload,
    };
  }
}
