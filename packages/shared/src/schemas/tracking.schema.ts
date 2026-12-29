import { z } from "zod";
import { CarrierCodeSchema, ParcelStatusSchema } from "../enums";

export function sanitizeTrackingNumber(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export const TrackLookupRequestSchema = z.object({
  trackingNumber: z
    .string()
    .trim()
    .min(5, "Tracking number must be at least 5 characters")
    .max(40, "Tracking number must be at most 40 characters")
    .transform(sanitizeTrackingNumber)
    .refine((val) => val.length >= 5, {
      message: "Tracking number must contain at least 5 alphanumeric characters",
    }),
  carrierOverride: CarrierCodeSchema.optional(),
  forceRefresh: z.boolean().optional().default(false),
});

export type TrackLookupRequest = z.infer<typeof TrackLookupRequestSchema>;

export const TrackingEventDtoSchema = z.object({
  id: z.string(),
  status: ParcelStatusSchema,
  description: z.string(),
  location: z.string().nullable(),
  occurredAt: z.string().datetime(),
});

export type TrackingEventDto = z.infer<typeof TrackingEventDtoSchema>;

export const ParcelResponseDtoSchema = z.object({
  trackingNumber: z.string(),
  carrierCode: CarrierCodeSchema,
  currentStatus: ParcelStatusSchema,
  isDelivered: z.boolean(),
  lastSyncedAt: z.string().datetime(),
  fromCache: z.boolean(),
  events: z.array(TrackingEventDtoSchema),
});

export type ParcelResponseDto = z.infer<typeof ParcelResponseDtoSchema>;

export const TrackingNotFoundResponseSchema = z.object({
  code: z.literal("NOT_FOUND"),
  message: z.string(),
  candidates: z.array(CarrierCodeSchema),
});

export type TrackingNotFoundResponse = z.infer<typeof TrackingNotFoundResponseSchema>;
