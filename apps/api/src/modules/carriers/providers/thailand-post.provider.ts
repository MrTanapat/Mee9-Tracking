import type { CarrierCode } from "@mee9/shared";
import { env } from "../../../config/env";
import {
  isDeliveredStatus,
  normalizeThailandPostStatus,
} from "../normalizer";
import type {
  CarrierProvider,
  ProviderTrackingEvent,
  ProviderTrackingResult,
} from "./provider.interface";

const AUTH_URL =
  "https://trackapi.thailandpost.co.th/post/api/v1/authenticate/token";
const TRACK_URL = "https://trackapi.thailandpost.co.th/post/api/v1/track";
const REQUEST_TIMEOUT_MS = 5000;

interface ThailandPostTrackItem {
  barcode: string;
  status: string;
  status_description: string;
  status_date: string;
  location: string;
  delivery_description?: string;
}

interface ThailandPostTrackResponse {
  response?: {
    items?: Record<string, ThailandPostTrackItem[]>;
    track_count?: {
      track_date?: string;
      count_number?: number;
      track_count_limit?: number;
    };
  };
}

export class ThailandPostProvider implements CarrierProvider {
  public readonly name = "THAILAND_POST";
  private sessionToken: string | null = null;
  private tokenExpiresAt = 0;

  supports(carrier: CarrierCode): boolean {
    return carrier === "THAILAND_POST" && Boolean(env.THAILAND_POST_API_TOKEN);
  }

  private async fetchSessionToken(): Promise<string> {
    if (this.sessionToken && Date.now() < this.tokenExpiresAt) {
      return this.sessionToken;
    }

    const configuredToken = (env.THAILAND_POST_API_TOKEN ?? "").trim();

    // If user supplied a JWT session token directly, use it as-is
    if (configuredToken.split(".").length === 3) {
      this.sessionToken = configuredToken;
      this.tokenExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
      return configuredToken;
    }

    const res = await fetch(AUTH_URL, {
      method: "POST",
      headers: {
        Authorization: `Token ${configuredToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Thailand Post auth failed with status ${res.status}`);
    }

    const data = (await res.json()) as { token?: string; expire?: string };
    if (!data.token) {
      throw new Error("Thailand Post auth response missing token");
    }

    this.sessionToken = data.token;
    // Cache token for 24 hours (actual expiry is ~30 days)
    this.tokenExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
    return data.token;
  }

  async fetchTracking(
    trackingNumber: string,
    carrier: CarrierCode,
  ): Promise<ProviderTrackingResult | null> {
    if (!this.supports(carrier)) return null;

    let token = await this.fetchSessionToken();

    const doRequest = async (authToken: string) =>
      fetch(TRACK_URL, {
        method: "POST",
        headers: {
          Authorization: `Token ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "all",
          language: "TH",
          barcode: [trackingNumber],
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

    let res = await doRequest(token);

    // Retry once if session token expired early
    if (res.status === 401) {
      this.sessionToken = null;
      this.tokenExpiresAt = 0;
      token = await this.fetchSessionToken();
      res = await doRequest(token);
    }

    if (!res.ok) {
      throw new Error(`Thailand Post track failed with status ${res.status}`);
    }

    const payload = (await res.json()) as ThailandPostTrackResponse;
    const rawItems = payload.response?.items?.[trackingNumber] ?? [];

    if (rawItems.length === 0) {
      return null;
    }

    const events: ProviderTrackingEvent[] = rawItems
      .map((item) => {
        const status = normalizeThailandPostStatus(item.status);
        const description = item.delivery_description
          ? `${item.status_description} (${item.delivery_description})`
          : item.status_description;
        return {
          status,
          description,
          location: item.location || null,
          occurredAt: new Date(item.status_date),
        };
      })
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());

    const currentStatus = events[0]?.status ?? "UNKNOWN";

    return {
      found: true,
      carrierCode: "THAILAND_POST",
      providerName: this.name,
      currentStatus,
      isDelivered: isDeliveredStatus(currentStatus),
      events,
      rawPayload: payload,
    };
  }
}
