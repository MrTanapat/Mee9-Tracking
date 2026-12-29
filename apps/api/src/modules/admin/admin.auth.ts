import { createMiddleware } from "hono/factory";
import { createClient } from "@supabase/supabase-js";
import type { AdminProfileDto, AdminRole } from "@mee9/shared";
import { env } from "../../config/env";
import { AppError } from "../../common/errors";
import { prisma } from "../../common/prisma";

export type AdminVariables = {
  adminRole: AdminRole;
  adminAuthSource: "supabase_sso" | "dev_api_key";
  adminUser: AdminProfileDto | null;
};

const ROLE_PRIORITY: Record<AdminRole, number> = {
  VIEWER: 1,
  SUPPORT: 2,
  ADMIN: 3,
};

let supabaseAuthClient: ReturnType<typeof createClient> | null = null;

function getSupabaseAuthClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return null;
  }
  if (!supabaseAuthClient) {
    supabaseAuthClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseAuthClient;
}

function toProfileDto(user: {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}): AdminProfileDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

function resolveRoleFromDevKey(apiKey: string | undefined): AdminRole | null {
  if (!apiKey) return null;
  if (apiKey === env.ADMIN_API_KEY) return "ADMIN";
  if (apiKey === env.SUPPORT_API_KEY) return "SUPPORT";
  if (apiKey === env.VIEWER_API_KEY) return "VIEWER";
  return null;
}

export function getPermissionsForRole(role: AdminRole) {
  return {
    canReadDashboard: true,
    canForceRefresh: ROLE_PRIORITY[role] >= ROLE_PRIORITY.SUPPORT,
    canDeleteCache: ROLE_PRIORITY[role] >= ROLE_PRIORITY.ADMIN,
    canManageUsers: ROLE_PRIORITY[role] >= ROLE_PRIORITY.ADMIN,
  };
}

export const requireAdminAuth = createMiddleware<{ Variables: AdminVariables }>(
  async (c, next) => {
    const authHeader = c.req.header("authorization");

    // 1. Primary path: Supabase Google SSO Bearer JWT + DB AdminUser Allowlist
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length).trim();
      const supabase = getSupabaseAuthClient();

      if (!supabase) {
        throw new AppError(
          "Supabase Auth is not configured on API server (SUPABASE_URL / SUPABASE_ANON_KEY missing)",
          500,
          "AUTH_NOT_CONFIGURED",
        );
      }

      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data.user?.email) {
        throw new AppError(
          "Invalid or expired SSO session token",
          401,
          "UNAUTHORIZED",
        );
      }

      const email = data.user.email.toLowerCase();
      const dbUser = await prisma.adminUser.findUnique({ where: { email } });

      if (!dbUser) {
        throw new AppError(
          `อีเมล ${email} ยังไม่ได้รับอนุญาตให้เข้าใช้งาน Mee9 Admin กรุณาติดต่อผู้ดูแลระบบ`,
          403,
          "NOT_ALLOWLISTED",
        );
      }

      if (!dbUser.isActive) {
        throw new AppError(
          `บัญชี ${email} ถูกปิดการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ`,
          403,
          "ACCOUNT_DISABLED",
        );
      }

      const metadata = data.user.user_metadata as
        | { full_name?: string; name?: string; avatar_url?: string }
        | undefined;

      // Sync lastLoginAt & fill missing avatar/name from Google on login
      const updatedUser = await prisma.adminUser.update({
        where: { id: dbUser.id },
        data: {
          lastLoginAt: new Date(),
          avatarUrl: dbUser.avatarUrl ?? metadata?.avatar_url ?? null,
        },
      });

      c.set("adminRole", updatedUser.role);
      c.set("adminAuthSource", "supabase_sso");
      c.set("adminUser", toProfileDto(updatedUser));
      await next();
      return;
    }

    // 2. Optional Dev Fallback: x-admin-key (for local testing before Google OAuth is configured)
    const apiKey = c.req.header("x-admin-key");
    const devRole = resolveRoleFromDevKey(apiKey);
    if (devRole) {
      c.set("adminRole", devRole);
      c.set("adminAuthSource", "dev_api_key");
      c.set("adminUser", null);
      await next();
      return;
    }

    throw new AppError(
      "Unauthorized: please sign in with Google SSO or provide a valid x-admin-key",
      401,
      "UNAUTHORIZED",
    );
  },
);

export function requireRole(allowedRoles: AdminRole[]) {
  return createMiddleware<{ Variables: AdminVariables }>(async (c, next) => {
    const role = c.get("adminRole");
    if (!role || !allowedRoles.includes(role)) {
      throw new AppError(
        `Forbidden: requires one of [${allowedRoles.join(", ")}]`,
        403,
        "FORBIDDEN",
      );
    }
    await next();
  });
}
