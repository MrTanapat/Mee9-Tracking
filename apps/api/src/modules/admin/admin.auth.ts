import { createMiddleware } from "hono/factory";
import type { AdminRole } from "@mee9/shared";
import { env } from "../../config/env";
import { AppError } from "../../common/errors";

export type AdminVariables = {
  adminRole: AdminRole;
};

const ROLE_PRIORITY: Record<AdminRole, number> = {
  VIEWER: 1,
  SUPPORT: 2,
  ADMIN: 3,
};

function resolveRoleFromKey(apiKey: string | undefined): AdminRole | null {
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
    canManageProviders: ROLE_PRIORITY[role] >= ROLE_PRIORITY.ADMIN,
  };
}

export const requireAdminAuth = createMiddleware<{ Variables: AdminVariables }>(
  async (c, next) => {
    const apiKey = c.req.header("x-admin-key");
    const role = resolveRoleFromKey(apiKey);

    if (!role) {
      throw new AppError(
        "Unauthorized: valid x-admin-key header is required",
        401,
        "UNAUTHORIZED",
      );
    }

    c.set("adminRole", role);
    await next();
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
