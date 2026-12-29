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
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
        <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Cache Hit Ratio */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Cache Hit Ratio (Last 24h)
            </h2>
          </div>
          <span className="text-sm font-bold text-emerald-700">
            {cacheSummary.cacheHitRatioPercent}% cached
          </span>
        </div>

        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-emerald-500 transition-all"
            style={{ width: `${cacheWidth}%` }}
          />
          <div
            className="bg-amber-400 transition-all"
            style={{ width: `${liveWidth}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Supabase Cache:{" "}
            <strong className="text-slate-900">
              {cacheSummary.cacheHits.toLocaleString()}
            </strong>
          </span>
          <span>
            Live External API:{" "}
            <strong className="text-slate-900">
              {cacheSummary.liveApiCalls.toLocaleString()}
            </strong>
          </span>
          <span>
            Total:{" "}
            <strong className="text-slate-900">
              {cacheSummary.totalLookups.toLocaleString()}
            </strong>
          </span>
        </div>

        {carrierBreakdown.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs font-medium text-slate-500">
              Parcels by Carrier
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {carrierBreakdown.map((item) => (
                <span
                  key={item.carrierCode}
                  className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                >
                  {item.carrierCode}: {item.count}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Monthly Provider Quotas */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Monthly API Quota Guardrail
          </h2>
        </div>

        {quotas.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No provider quota records configured yet. Run database seed to initialize.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {quotas.map((quota) => (
              <div key={quota.providerName}>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-800">
                    {quota.providerName}
                    {quota.isLowQuota && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Low quota
                      </span>
                    )}
                  </span>
                  <span className="text-slate-600">
                    {quota.monthlyUsed.toLocaleString()} /{" "}
                    {quota.monthlyLimit.toLocaleString()} ({quota.usagePercent}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      quota.usagePercent >= 90
                        ? "bg-rose-500"
                        : quota.isLowQuota
                          ? "bg-amber-500"
                          : "bg-sky-500",
                    )}
                    style={{
                      width: `${Math.min(Math.max(quota.usagePercent, 0), 100)}%`,
                    }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {quota.remaining.toLocaleString()} calls remaining this month
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
