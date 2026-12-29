import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AdminParcelListQuerySchema } from "@mee9/shared";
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
      permissions: getPermissionsForRole(role),
    });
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
