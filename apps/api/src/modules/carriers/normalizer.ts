import type { ParcelStatus } from "@mee9/shared";

/**
 * Maps Thailand Post official status codes to unified ParcelStatus.
 * Reference: Thailand Post Track & Trace API status codes.
 */
export function normalizeThailandPostStatus(code: string | undefined): ParcelStatus {
  if (!code) return "UNKNOWN";
  const prefix = code.slice(0, 1);

  switch (code) {
    case "101":
    case "102":
    case "103":
      return "INFO_RECEIVED";
    case "301":
      return "OUT_FOR_DELIVERY";
    case "501":
      return "DELIVERED";
    case "401":
    case "402":
    case "403":
    case "901":
      return "EXCEPTION";
    default:
      if (prefix === "2") return "IN_TRANSIT";
      if (prefix === "3") return "OUT_FOR_DELIVERY";
      if (prefix === "4" || prefix === "9") return "EXCEPTION";
      if (prefix === "5") return "DELIVERED";
      return "UNKNOWN";
  }
}

/**
 * Maps Track123 / generic aggregator status strings to unified ParcelStatus.
 */
export function normalizeGenericStatus(rawStatus: string | undefined): ParcelStatus {
  if (!rawStatus) return "UNKNOWN";
  const normalized = rawStatus.trim().toLowerCase().replace(/[\s-]+/g, "_");

  if (
    normalized.includes("delivered") ||
    normalized === "complete" ||
    normalized === "signed"
  ) {
    return "DELIVERED";
  }

  if (
    normalized.includes("out_for_delivery") ||
    normalized.includes("pickup") ||
    normalized === "delivering"
  ) {
    return "OUT_FOR_DELIVERY";
  }

  if (
    normalized.includes("exception") ||
    normalized.includes("fail") ||
    normalized.includes("return") ||
    normalized.includes("undelivered") ||
    normalized.includes("expired") ||
    normalized.includes("cancel")
  ) {
    return "EXCEPTION";
  }

  if (
    normalized.includes("in_transit") ||
    normalized.includes("transit") ||
    normalized.includes("depart") ||
    normalized.includes("arriv")
  ) {
    return "IN_TRANSIT";
  }

  if (
    normalized.includes("info_received") ||
    normalized.includes("init") ||
    normalized.includes("pending") ||
    normalized.includes("waiting") ||
    normalized.includes("manifest")
  ) {
    return "INFO_RECEIVED";
  }

  return "UNKNOWN";
}

export function isDeliveredStatus(status: ParcelStatus): boolean {
  return status === "DELIVERED";
}
