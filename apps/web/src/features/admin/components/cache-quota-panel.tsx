"use client";

import type { AdminOverviewResponse } from "@mee9/shared";
import { AlertTriangle, Database, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";

interface CacheQuotaPanelProps {
  data?: AdminOverviewResponse;
  isLoading: boolean;
  isError: boolean;
}

export function CacheQuotaPanel({
  data,
  isLoading,
  isError,
}: CacheQuotaPanelProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="h-36 animate-pulse rounded-xl border border-[#e4e4e7] bg-white p-5 lg:col-span-3" />
        <div className="h-36 animate-pulse rounded-xl border border-[#e4e4e7] bg-white p-5 lg:col-span-2" />
      </div>
    );
  }

  if (isError || !data) {
    return null;
  }

  const { cacheSummary, quotas, carrierBreakdown } = data;
  const cacheWidth = Math.min(Math.max(cacheSummary.cacheHitRatioPercent, 0), 100);
  const liveWidth = Math.max(100 - cacheWidth, 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      {/* Cache Ratio (dominant wide panel) */}
      <div className="rounded-xl border border-[#e4e4e7] bg-white p-5 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-500" strokeWidth={1.5} />
            <h2 className="text-sm font-medium text-slate-900">
              Cache Ratio
            </h2>
          </div>
          <span className="text-sm font-semibold text-emerald-700 tabular-nums">
            {cacheSummary.cacheHitRatioPercent}%
          </span>
        </div>

        <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-emerald-500"
            style={{ width: `${cacheWidth}%` }}
            title={`Cache: ${cacheSummary.cacheHits}`}
          />
          <div
            className="bg-slate-300"
            style={{ width: `${liveWidth}%` }}
            title={`Live API: ${cacheSummary.liveApiCalls}`}
          />
        </div>

        <div className="mt-3 flex items-center gap-4 text-xs text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {cacheSummary.cacheHits.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-300" />
            {cacheSummary.liveApiCalls.toLocaleString()}
          </span>
        </div>

        {carrierBreakdown.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#f0f0f2] pt-3">
            {carrierBreakdown.map((item) => (
              <span
                key={item.carrierCode}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#e4e4e7] bg-[#fafafa] px-2 py-0.5 text-[11px] text-slate-700 tabular-nums"
              >
                <span>{item.carrierCode}</span>
                <span className="font-semibold text-slate-900">
                  {item.count}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* API Quotas (compact companion panel) */}
      <div className="rounded-xl border border-[#e4e4e7] bg-white p-5 lg:col-span-2">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-slate-500" strokeWidth={1.5} />
          <h2 className="text-sm font-medium text-slate-900">API Quota</h2>
        </div>

        {quotas.length === 0 ? (
          <p className="mt-4 text-xs text-slate-400">ไม่มีข้อมูล</p>
        ) : (
          <div className="mt-4 space-y-3.5">
            {quotas.map((quota) => (
              <div key={quota.providerName}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                    {quota.providerName}
                    {quota.isLowQuota && (
                      <AlertTriangle
                        className="h-3.5 w-3.5 text-amber-500"
                        aria-label="ใกล้เต็ม"
                      />
                    )}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {quota.monthlyUsed.toLocaleString()} /{" "}
                    {quota.monthlyLimit.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      quota.usagePercent >= 90
                        ? "bg-rose-500"
                        : quota.isLowQuota
                          ? "bg-amber-500"
                          : "bg-emerald-500",
                    )}
                    style={{
                      width: `${Math.min(Math.max(quota.usagePercent, 0), 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
