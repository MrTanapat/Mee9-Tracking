import { serve } from "@hono/node-server";
import { app } from "./app";
import { env } from "./config/env";

serve(
  {
    fetch: app.fetch,
    port: env.PORT,
  },
  (info) => {
    console.log(`Mee9 API listening on http://localhost:${info.port}`);
  },
);
