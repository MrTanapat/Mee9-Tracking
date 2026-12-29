import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  USE_MOCK_PROVIDERS: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  THAILAND_POST_API_TOKEN: z.string().optional(),
  AGGREGATOR_API_KEY: z.string().optional(),

  // Supabase Auth (Google SSO JWT verification)
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),

  // Optional dev fallback keys (for testing before Google SSO is configured)
  ADMIN_API_KEY: z.string().min(8).default("dev-admin-key-change-me"),
  SUPPORT_API_KEY: z.string().min(8).default("dev-support-key-change-me"),
  VIEWER_API_KEY: z.string().min(8).default("dev-viewer-key-change-me"),
});

export type Env = z.infer<typeof EnvSchema>;

export const env: Env = EnvSchema.parse(process.env);
