import type { CarrierCode } from "@mee9/shared";
import { sanitizeTrackingNumber } from "@mee9/shared";

export interface CarrierCandidate {
  carrierCode: CarrierCode;
  score: number;
  reason: string;
  checksumValid?: boolean;
}

const UPU_S10_WEIGHTS = [8, 6, 4, 2, 3, 5, 9, 7] as const;

/**
 * Validates the 9th digit check digit of a 13-character UPU S10 tracking number
 * using the official Modulo 11 algorithm.
 */
export function verifyUpuS10Checksum(trackingNumber: string): boolean {
  const normalized = sanitizeTrackingNumber(trackingNumber);
  if (!/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(normalized)) {
    return false;
  }

  const serialDigits = normalized.slice(2, 10);
  const actualCheckDigit = Number(normalized[10]);

  let weightedSum = 0;
  for (let i = 0; i < UPU_S10_WEIGHTS.length; i += 1) {
    const digit = Number(serialDigits[i]);
    const weight = UPU_S10_WEIGHTS[i] ?? 0;
    weightedSum += digit * weight;
  }

  const remainder = weightedSum % 11;
  const calculated = 11 - remainder;
  const expectedCheckDigit =
    calculated === 10 ? 0 : calculated === 11 ? 5 : calculated;

  return actualCheckDigit === expectedCheckDigit;
}

/**
 * Scores candidate Thai carriers deterministically for a given tracking number.
 * Returns candidates sorted by highest confidence score first.
 */
export function detectCarrierCandidates(rawInput: string): CarrierCandidate[] {
  const trackingNumber = sanitizeTrackingNumber(rawInput);
  if (trackingNumber.length < 5) {
    return [];
  }

  const candidates = new Map<CarrierCode, CarrierCandidate>();

  const register = (candidate: CarrierCandidate) => {
    const existing = candidates.get(candidate.carrierCode);
    if (!existing || candidate.score > existing.score) {
      candidates.set(candidate.carrierCode, candidate);
    }
  };

  // 1. Thailand Post — UPU S10 Standard (2 letters + 9 digits + TH)
  if (/^[A-Z]{2}\d{9}TH$/.test(trackingNumber)) {
    const checksumValid = verifyUpuS10Checksum(trackingNumber);
    if (checksumValid) {
      return [
        {
          carrierCode: "THAILAND_POST",
          score: 100,
          reason: "UPU S10 format matched with valid Modulo 11 checksum",
          checksumValid: true,
        },
      ];
    }

    register({
      carrierCode: "THAILAND_POST",
      score: 75,
      reason: "UPU S10 TH format matched (checksum mismatch)",
      checksumValid: false,
    });
  }

  // 2. SPX Express explicit prefix (SPXTH...)
  if (/^SPXTH[A-Z0-9]{8,14}$/.test(trackingNumber)) {
    register({
      carrierCode: "SPX",
      score: 95,
      reason: "Explicit SPXTH prefix matched",
    });
  }

  // 3. J&T Express explicit prefix (JTTH + 12 digits)
  if (/^JTTH\d{12}$/.test(trackingNumber)) {
    register({
      carrierCode: "JNT",
      score: 95,
      reason: "Explicit JTTH prefix matched",
    });
  }

  // 4. KEX (formerly Kerry Express) known prefixes
  if (/^(?:KEX|KET|TBK|SDOF|SHP|CON|KERDO)[A-Z0-9]{6,15}$/.test(trackingNumber)) {
    register({
      carrierCode: "KEX",
      score: 90,
      reason: "Known KEX/Kerry prefix matched",
    });
  }

  // 5. TH prefix collision zone (Flash Express vs SPX Express vs J&T TH)
  if (/^TH[A-Z0-9]{10,16}$/.test(trackingNumber)) {
    // TH + 12 pure digits -> J&T partner/cross-border or Flash
    if (/^TH\d{12}$/.test(trackingNumber)) {
      register({
        carrierCode: "FLASH",
        score: 72,
        reason: "TH + 12 digits (collision zone: Flash/J&T)",
      });
      register({
        carrierCode: "JNT",
        score: 68,
        reason: "TH + 12 digits (J&T partner format)",
      });
    } else if (/^TH\d{10,13}[A-Z]$/.test(trackingNumber)) {
      // Digits ending with single uppercase letter -> strongly SPX or Flash
      register({
        carrierCode: "FLASH",
        score: 78,
        reason: "TH + digits + trailing letter (collision zone: Flash/SPX)",
      });
      register({
        carrierCode: "SPX",
        score: 76,
        reason: "TH + digits + trailing letter (collision zone: SPX/Flash)",
      });
    } else {
      // Contains internal letters (e.g., TH0876G5S6FA77) -> typically Flash Express
      register({
        carrierCode: "FLASH",
        score: 82,
        reason: "TH alphanumeric body typical of Flash Express",
      });
      register({
        carrierCode: "SPX",
        score: 55,
        reason: "TH prefix fallback candidate for SPX",
      });
    }
  }

  // 6. J&T Express standard domestic 12-digit numeric waybill
  if (/^\d{12}$/.test(trackingNumber)) {
    const isCommonPrefix = /^(?:82|83|61|62)/.test(trackingNumber);
    register({
      carrierCode: "JNT",
      score: isCommonPrefix ? 88 : 65,
      reason: isCommonPrefix
        ? "12-digit numeric J&T domestic prefix matched"
        : "12-digit numeric fallback for J&T",
    });
  }

  return Array.from(candidates.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

/**
 * Returns top 1–3 candidate carrier codes sorted by confidence.
 * Used by TrackingService for parallel probing.
 */
export function detectCarriers(rawInput: string): CarrierCode[] {
  return detectCarrierCandidates(rawInput).map((c) => c.carrierCode);
}
