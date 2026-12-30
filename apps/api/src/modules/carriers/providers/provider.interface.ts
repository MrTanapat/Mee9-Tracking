import type { CarrierCode, ParcelStatus } from "@mee9/shared";

export interface ProviderTrackingEvent {
  status: ParcelStatus;
  description: string;
  location?: string | null;
  occurredAt: Date;
}

export interface ProviderTrackingResult {
  found: boolean;
  carrierCode: CarrierCode;
  providerName: string;
  currentStatus: ParcelStatus;
  isDelivered: boolean;
  events: ProviderTrackingEvent[];
  rawPayload?: unknown;
}

export interface CarrierProvider {
  readonly name: string;
  supports(carrier: CarrierCode): boolean;
  fetchTracking(
    trackingNumber: string,
    carrier: CarrierCode,
  ): Promise<ProviderTrackingResult | null>;
}
