import { z } from "zod";
import { CarrierCodeSchema, ParcelStatusSchema } from "../enums";

export const AdminRoleSchema = z.enum(["ADMIN", "SUPPORT", "VIEWER"]);
export type AdminRole = z.infer<typeof AdminRoleSchema>;

export const AdminProfileDtoSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  role: AdminRoleSchema,
  isActive: z.boolean(),
  lastLoginAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type AdminProfileDto = z.infer<typeof AdminProfileDtoSchema>;

export const UpdateMyProfileRequestSchema = z.object({
  name: z.string().trim().min(1, "กรุณาระบุชื่อ").max(80),
  avatarUrl: z
    .string()
    .trim()
    .url("URL รูปโปรไฟล์ไม่ถูกต้อง")
    .nullable()
    .optional(),
});
export type UpdateMyProfileRequest = z.infer<typeof UpdateMyProfileRequestSchema>;

export const CreateAdminUserRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email("รูปแบบอีเมลไม่ถูกต้อง")
    .transform((v) => v.toLowerCase()),
  name: z.string().trim().min(1, "กรุณาระบุชื่อ").max(80),
  role: AdminRoleSchema.default("VIEWER"),
});
export type CreateAdminUserRequest = z.infer<typeof CreateAdminUserRequestSchema>;

export const UpdateAdminUserRequestSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  role: AdminRoleSchema.optional(),
  isActive: z.boolean().optional(),
});
export type UpdateAdminUserRequest = z.infer<typeof UpdateAdminUserRequestSchema>;

export const AdminUserListResponseSchema = z.object({
  items: z.array(AdminProfileDtoSchema),
  total: z.number().int().nonnegative(),
});
export type AdminUserListResponse = z.infer<typeof AdminUserListResponseSchema>;

export const AdminMeResponseSchema = z.object({
  role: AdminRoleSchema,
  authSource: z.enum(["supabase_sso", "dev_api_key"]),
  profile: AdminProfileDtoSchema.nullable(),
  permissions: z.object({
    canReadDashboard: z.boolean(),
    canForceRefresh: z.boolean(),
    canDeleteCache: z.boolean(),
    canManageUsers: z.boolean(),
  }),
});
export type AdminMeResponse = z.infer<typeof AdminMeResponseSchema>;

export const KpiMetricSchema = z.object({
  value: z.number(),
  previousValue: z.number(),
  deltaPercent: z.number().nullable(),
});
export type KpiMetric = z.infer<typeof KpiMetricSchema>;

export const CarrierQuotaItemSchema = z.object({
  providerName: z.string(),
  monthlyLimit: z.number().int().nonnegative(),
  monthlyUsed: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
  usagePercent: z.number(),
  isLowQuota: z.boolean(),
});
export type CarrierQuotaItem = z.infer<typeof CarrierQuotaItemSchema>;

export const AdminOverviewResponseSchema = z.object({
  generatedAt: z.string().datetime(),
  periodDays: z.number().int().positive(),
  kpis: z.object({
    dailyLookups: KpiMetricSchema,
    cacheHitRate: KpiMetricSchema,
    autoDetectSuccessRate: KpiMetricSchema,
    remainingApiQuota: KpiMetricSchema,
  }),
  cacheSummary: z.object({
    totalLookups: z.number().int().nonnegative(),
    cacheHits: z.number().int().nonnegative(),
    liveApiCalls: z.number().int().nonnegative(),
    cacheHitRatioPercent: z.number(),
  }),
  quotas: z.array(CarrierQuotaItemSchema),
  carrierBreakdown: z.array(
    z.object({
      carrierCode: CarrierCodeSchema,
      count: z.number().int().nonnegative(),
    }),
  ),
});
export type AdminOverviewResponse = z.infer<typeof AdminOverviewResponseSchema>;

export const AdminParcelSortFieldSchema = z.enum([
  "lastSyncedAt",
  "createdAt",
  "trackingNumber",
  "currentStatus",
]);
export type AdminParcelSortField = z.infer<typeof AdminParcelSortFieldSchema>;

export const SortOrderSchema = z.enum(["asc", "desc"]);
export type SortOrder = z.infer<typeof SortOrderSchema>;

export const AdminParcelListQuerySchema = z.object({
  search: z.string().trim().max(40).optional(),
  carrier: CarrierCodeSchema.optional(),
  status: ParcelStatusSchema.optional(),
  sort: AdminParcelSortFieldSchema.optional().default("lastSyncedAt"),
  order: SortOrderSchema.optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(10),
});
export type AdminParcelListQuery = z.infer<typeof AdminParcelListQuerySchema>;

export const AdminParcelRowSchema = z.object({
  id: z.string(),
  trackingNumber: z.string(),
  carrierCode: CarrierCodeSchema,
  currentStatus: ParcelStatusSchema,
  isDelivered: z.boolean(),
  lastSyncedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  eventCount: z.number().int().nonnegative(),
});
export type AdminParcelRow = z.infer<typeof AdminParcelRowSchema>;

export const AdminParcelListResponseSchema = z.object({
  items: z.array(AdminParcelRowSchema),
  pagination: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    totalItems: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});
export type AdminParcelListResponse = z.infer<typeof AdminParcelListResponseSchema>;
