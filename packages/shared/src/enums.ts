import { z } from "zod";

export const CarrierCodeSchema = z.enum([
  "THAILAND_POST",
  "FLASH",
  "SPX",
  "JNT",
  "KEX",
  "UNKNOWN",
]);

export type CarrierCode = z.infer<typeof CarrierCodeSchema>;

export const ParcelStatusSchema = z.enum([
  "INFO_RECEIVED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "EXCEPTION",
  "UNKNOWN",
]);

export type ParcelStatus = z.infer<typeof ParcelStatusSchema>;
