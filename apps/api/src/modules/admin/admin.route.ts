import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  AdminParcelListQuerySchema,
  CreateAdminUserRequestSchema,
  UpdateAdminUserRequestSchema,
  UpdateMyProfileRequestSchema,
} from "@mee9/shared";
import { AppError } from "../../common/errors";
import {
  getPermissionsForRole,
  requireAdminAuth,
  requireRole,
  type AdminVariables,
} from "./admin.auth";
import { AdminService } from "./admin.service";

const adminService = new AdminService();

export const adminRoute = new Hono<{ Variables: AdminVariables }>();

// Enforce RBAC authentication on ALL admin routes
adminRoute.use("*", requireAdminAuth);

adminRoute.get(
  "/me",
  requireRole(["ADMIN", "SUPPORT", "VIEWER"]),
  (c) => {
    const role = c.get("adminRole");
    return c.json({
      role,
      authSource: c.get("adminAuthSource"),
      profile: c.get("adminUser"),
      permissions: getPermissionsForRole(role),
    });
  },
);

adminRoute.patch(
  "/profile",
  requireRole(["ADMIN", "SUPPORT", "VIEWER"]),
  zValidator("json", UpdateMyProfileRequestSchema),
  async (c) => {
    const user = c.get("adminUser");
    if (!user) {
      throw new AppError(
        "กรุณาเข้าสู่ระบบด้วย Google SSO เพื่อแก้ไขโปรไฟล์",
        400,
        "PROFILE_UNAVAILABLE",
      );
    }
    const input = c.req.valid("json");
    const updated = await adminService.updateMyProfile(user.id, input);
    return c.json(updated);
  },
);

adminRoute.get(
  "/overview",
  requireRole(["ADMIN", "SUPPORT", "VIEWER"]),
  async (c) => {
    const overview = await adminService.getOverview();
    return c.json(overview);
  },
);

adminRoute.get(
  "/parcels",
  requireRole(["ADMIN", "SUPPORT", "VIEWER"]),
  zValidator("query", AdminParcelListQuerySchema),
  async (c) => {
    const query = c.req.valid("query");
    const result = await adminService.listParcels(query);
    return c.json(result);
  },
);

adminRoute.delete(
  "/parcels/:id",
  requireRole(["ADMIN"]),
  async (c) => {
    const id = c.req.param("id");
    await adminService.deleteParcel(id);
    return c.json({ deleted: true, id });
  },
);

// ---- User Management (ADMIN only) ----

adminRoute.get(
  "/users",
  requireRole(["ADMIN"]),
  async (c) => {
    const result = await adminService.listAdminUsers();
    return c.json(result);
  },
);

adminRoute.post(
  "/users",
  requireRole(["ADMIN"]),
  zValidator("json", CreateAdminUserRequestSchema),
  async (c) => {
    const input = c.req.valid("json");
    const created = await adminService.createAdminUser(input);
    return c.json(created, 201);
  },
);

adminRoute.patch(
  "/users/:id",
  requireRole(["ADMIN"]),
  zValidator("json", UpdateAdminUserRequestSchema),
  async (c) => {
    const id = c.req.param("id");
    const input = c.req.valid("json");
    const actor = c.get("adminUser");
    const updated = await adminService.updateAdminUser(
      id,
      input,
      actor?.id ?? null,
    );
    return c.json(updated);
  },
);

adminRoute.delete(
  "/users/:id",
  requireRole(["ADMIN"]),
  async (c) => {
    const id = c.req.param("id");
    const actor = c.get("adminUser");
    const result = await adminService.deleteAdminUser(id, actor?.id ?? null);
    return c.json(result);
  },
);
