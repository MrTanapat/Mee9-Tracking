import { Hono } from "hono";
import { cors } from "hono/cors";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { env } from "./config/env";
import { AppError } from "./common/errors";
import { adminRoute } from "./modules/admin/admin.route";
import { trackingRoute } from "./modules/tracking/tracking.route";

export const app = new Hono();

app.use(
  "*",
  cors({
    origin: env.FRONTEND_URL,
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "x-admin-key"],
  }),
);

app.onError((err, c) => {
  if (err instanceof AppError) {
    return c.json(
      {
        code: err.code,
        message: err.message,
        ...err.details,
      },
      err.statusCode as ContentfulStatusCode,
    );
  }

  console.error("Unhandled API error:", err);
  return c.json(
    {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
    },
    500,
  );
});

app.get("/health", (c) => {
  return c.json({
    status: "ok",
    service: "@mee9/api",
    mockProviders: env.USE_MOCK_PROVIDERS,
    timestamp: new Date().toISOString(),
  });
});

app.route("/api/v1/admin", adminRoute);
app.route("/api/v1/tracking", trackingRoute);
