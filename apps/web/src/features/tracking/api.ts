import type {
  ParcelResponseDto,
  TrackLookupRequest,
} from "@mee9/shared";
import { apiRequest } from "@/lib/api-client";

export async function lookupTracking(
  input: TrackLookupRequest,
): Promise<ParcelResponseDto> {
  return apiRequest<ParcelResponseDto>("/api/v1/tracking/lookup", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function fetchTrackingByNumber(
  trackingNumber: string,
): Promise<ParcelResponseDto> {
  return apiRequest<ParcelResponseDto>(
    `/api/v1/tracking/${encodeURIComponent(trackingNumber)}`,
    {
      cache: "no-store",
    },
  );
}
