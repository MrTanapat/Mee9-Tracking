import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { zValidator } from "@hono/zod-validator";
import {
  TrackLookupRequestSchema,
  sanitizeTrackingNumber,
} from "@mee9/shared";
import { AppError } from "../../common/errors";
import { TrackingService } from "./tracking.service";

const trackingService = new TrackingService();

// Basic in-memory IP rate limiter: 30 requests / minute per IP
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

const trackingRateLimiter = createMiddleware(async (c, next) => {
  const ip =
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    c.req.header("x-real-ip") ??
    "local";

  const now = Date.now();
  const bucket = ipBuckets.get(ip);

  if (!bucket || now >= bucket.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else if (bucket.count >= RATE_LIMIT_MAX) {
    throw new AppError(
      "ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่",
      429,
      "RATE_LIMITED",
    );
  } else {
    bucket.count += 1;
  }

  await next();
});

export const trackingRoute = new Hono();

trackingRoute.use("*", trackingRateLimiter);

trackingRoute.post(
  "/lookup",
  zValidator("json", TrackLookupRequestSchema),
  async (c) => {
    const input = c.req.valid("json");
    const result = await trackingService.lookup(input);
    return c.json(result);
  },
);

trackingRoute.get("/:trackingNumber", async (c) => {
  const raw = c.req.param("trackingNumber");
  const sanitized = sanitizeTrackingNumber(raw);
  if (sanitized.length < 5) {
    throw new AppError(
      "เลขพัสดุต้องมีอย่างน้อย 5 ตัวอักษร",
      400,
      "INVALID_TRACKING_NUMBER",
    );
  }

  const result = await trackingService.lookup({
    trackingNumber: sanitized,
    forceRefresh: false,
  });
  return c.json(result);
});
