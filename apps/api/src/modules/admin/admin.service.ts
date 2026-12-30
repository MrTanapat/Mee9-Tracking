import {
  type AdminOverviewResponse,
  type AdminParcelListQuery,
  type AdminParcelListResponse,
  type AdminProfileDto,
  type AdminRole,
  type AdminUserListResponse,
  type CarrierCode,
  type CreateAdminUserRequest,
  type UpdateAdminUserRequest,
  type UpdateMyProfileRequest,
  CarrierCodeSchema,
} from "@mee9/shared";
import { AppError } from "../../common/errors";
import { AdminRepository } from "./admin.repository";

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function calcDeltaPercent(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : 0;
  return roundOneDecimal(((current - previous) / previous) * 100);
}

function toCarrierCode(value: string): CarrierCode {
  const parsed = CarrierCodeSchema.safeParse(value);
  return parsed.success ? parsed.data : "UNKNOWN";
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

function summarizeLogs(
  logs: Array<{ fromCache: boolean; autoDetected: boolean }>,
) {
  const total = logs.length;
  const cacheHits = logs.filter((l) => l.fromCache).length;
  const autoDetected = logs.filter((l) => l.autoDetected).length;

  return {
    total,
    cacheHits,
    liveApiCalls: total - cacheHits,
    cacheHitRate: total === 0 ? 0 : roundOneDecimal((cacheHits / total) * 100),
    autoDetectRate:
      total === 0 ? 0 : roundOneDecimal((autoDetected / total) * 100),
  };
}

export class AdminService {
  constructor(private readonly repository = new AdminRepository()) {}

  async getOverview(): Promise<AdminOverviewResponse> {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0),
    );

    const [currentLogs, previousLogs, quotas, liveUsageGroups, carrierGroups] =
      await Promise.all([
        this.repository.getLookupLogsBetween(oneDayAgo, now),
        this.repository.getLookupLogsBetween(twoDaysAgo, oneDayAgo),
        this.repository.getProviderQuotas(),
        this.repository.getMonthlyLiveUsageByProvider(monthStart),
        this.repository.getCarrierBreakdown(),
      ]);

    const current = summarizeLogs(currentLogs);
    const previous = summarizeLogs(previousLogs);

    const liveUsageMap = new Map<string, number>();
    for (const group of liveUsageGroups) {
      if (group.providerName) {
        liveUsageMap.set(group.providerName, group._count._all);
      }
    }

    const quotaItems = quotas.map((q) => {
      const actualUsed = liveUsageMap.get(q.providerName) ?? 0;
      const remaining = Math.max(q.monthlyLimit - actualUsed, 0);
      const usagePercent =
        q.monthlyLimit === 0
          ? 0
          : roundOneDecimal((actualUsed / q.monthlyLimit) * 100);

      return {
        providerName: q.providerName,
        monthlyLimit: q.monthlyLimit,
        monthlyUsed: actualUsed,
        remaining,
        usagePercent,
        isLowQuota: usagePercent >= 80,
      };
    });

    const totalRemainingQuota = quotaItems.reduce(
      (sum, item) => sum + item.remaining,
      0,
    );
    const prevApproxRemaining = totalRemainingQuota + current.liveApiCalls;

    return {
      generatedAt: now.toISOString(),
      periodDays: 1,
      kpis: {
        dailyLookups: {
          value: current.total,
          previousValue: previous.total,
          deltaPercent: calcDeltaPercent(current.total, previous.total),
        },
        cacheHitRate: {
          value: current.cacheHitRate,
          previousValue: previous.cacheHitRate,
          deltaPercent: calcDeltaPercent(
            current.cacheHitRate,
            previous.cacheHitRate,
          ),
        },
        autoDetectSuccessRate: {
          value: current.autoDetectRate,
          previousValue: previous.autoDetectRate,
          deltaPercent: calcDeltaPercent(
            current.autoDetectRate,
            previous.autoDetectRate,
          ),
        },
        remainingApiQuota: {
          value: totalRemainingQuota,
          previousValue: prevApproxRemaining,
          deltaPercent: calcDeltaPercent(
            totalRemainingQuota,
            prevApproxRemaining,
          ),
        },
      },
      cacheSummary: {
        totalLookups: current.total,
        cacheHits: current.cacheHits,
        liveApiCalls: current.liveApiCalls,
        cacheHitRatioPercent: current.cacheHitRate,
      },
      quotas: quotaItems,
      carrierBreakdown: carrierGroups.map((group) => ({
        carrierCode: toCarrierCode(group.carrierCode),
        count: group._count._all,
      })),
    };
  }

  async listParcels(
    query: AdminParcelListQuery,
  ): Promise<AdminParcelListResponse> {
    const { items, totalItems } =
      await this.repository.findParcelsPaginated(query);
    const totalPages = Math.ceil(totalItems / query.pageSize);

    return {
      items: items.map((parcel) => ({
        id: parcel.id,
        trackingNumber: parcel.trackingNumber,
        carrierCode: toCarrierCode(parcel.carrierCode),
        currentStatus: parcel.currentStatus,
        isDelivered: parcel.isDelivered,
        lastSyncedAt: parcel.lastSyncedAt.toISOString(),
        createdAt: parcel.createdAt.toISOString(),
        eventCount: parcel._count.events,
      })),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        totalItems,
        totalPages,
      },
    };
  }

  async deleteParcel(id: string) {
    return this.repository.deleteParcelById(id);
  }

  // ---- Admin Profile & User Management ----

  async updateMyProfile(
    userId: string,
    input: UpdateMyProfileRequest,
  ): Promise<AdminProfileDto> {
    const updated = await this.repository.updateAdminUser(userId, {
      name: input.name,
      avatarUrl: input.avatarUrl === undefined ? undefined : input.avatarUrl,
    });
    return toProfileDto(updated);
  }

  async listAdminUsers(): Promise<AdminUserListResponse> {
    const users = await this.repository.listAdminUsers();
    return {
      items: users.map(toProfileDto),
      total: users.length,
    };
  }

  async createAdminUser(input: CreateAdminUserRequest): Promise<AdminProfileDto> {
    const existing = await this.repository.findAdminUserByEmail(input.email);
    if (existing) {
      throw new AppError(
        `อีเมล ${input.email} มีอยู่ในระบบแล้ว`,
        409,
        "USER_EXISTS",
      );
    }

    const created = await this.repository.createAdminUser(input);
    return toProfileDto(created);
  }

  async updateAdminUser(
    targetId: string,
    input: UpdateAdminUserRequest,
    actorUserId: string | null,
  ): Promise<AdminProfileDto> {
    const target = await this.repository.findAdminUserById(targetId);
    if (!target) {
      throw new AppError("ไม่พบผู้ใช้งานที่ระบุ", 404, "NOT_FOUND");
    }

    if (actorUserId && target.id === actorUserId && input.isActive === false) {
      throw new AppError(
        "ไม่สามารถปิดใช้งานบัญชีของตัวเองได้",
        400,
        "SELF_ACTION_FORBIDDEN",
      );
    }

    const willLoseAdmin =
      target.role === "ADMIN" &&
      target.isActive &&
      ((input.role !== undefined && input.role !== "ADMIN") ||
        input.isActive === false);

    if (willLoseAdmin) {
      const activeAdmins = await this.repository.countActiveAdmins();
      if (activeAdmins <= 1) {
        throw new AppError(
          "ต้องมีผู้ดูแลระบบระดับ ADMIN ที่ใช้งานได้อย่างน้อย 1 คน",
          400,
          "LAST_ADMIN_PROTECTED",
        );
      }
    }

    const updated = await this.repository.updateAdminUser(targetId, input);
    return toProfileDto(updated);
  }

  async deleteAdminUser(targetId: string, actorUserId: string | null) {
    const target = await this.repository.findAdminUserById(targetId);
    if (!target) {
      throw new AppError("ไม่พบผู้ใช้งานที่ระบุ", 404, "NOT_FOUND");
    }

    if (actorUserId && target.id === actorUserId) {
      throw new AppError(
        "ไม่สามารถลบบัญชีของตัวเองได้",
        400,
        "SELF_ACTION_FORBIDDEN",
      );
    }

    if (target.role === "ADMIN" && target.isActive) {
      const activeAdmins = await this.repository.countActiveAdmins();
      if (activeAdmins <= 1) {
        throw new AppError(
          "ไม่สามารถลบ ADMIN คนสุดท้ายในระบบได้",
          400,
          "LAST_ADMIN_PROTECTED",
        );
      }
    }

    await this.repository.deleteAdminUser(targetId);
    return { deleted: true, id: targetId };
  }
}
