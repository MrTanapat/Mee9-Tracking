import {
  type AdminOverviewResponse,
  type AdminParcelListQuery,
  type AdminParcelListResponse,
  type CarrierCode,
  CarrierCodeSchema,
} from "@mee9/shared";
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

    const [currentLogs, previousLogs, quotas, carrierGroups] =
      await Promise.all([
        this.repository.getLookupLogsBetween(oneDayAgo, now),
        this.repository.getLookupLogsBetween(twoDaysAgo, oneDayAgo),
        this.repository.getProviderQuotas(),
        this.repository.getCarrierBreakdown(),
      ]);

    const current = summarizeLogs(currentLogs);
    const previous = summarizeLogs(previousLogs);

    const quotaItems = quotas.map((q) => {
      const remaining = Math.max(q.monthlyLimit - q.monthlyUsed, 0);
      const usagePercent =
        q.monthlyLimit === 0
          ? 0
          : roundOneDecimal((q.monthlyUsed / q.monthlyLimit) * 100);

      return {
        providerName: q.providerName,
        monthlyLimit: q.monthlyLimit,
        monthlyUsed: q.monthlyUsed,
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
}
