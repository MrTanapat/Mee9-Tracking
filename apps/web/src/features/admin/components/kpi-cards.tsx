"use client";

import type { AdminOverviewResponse, KpiMetric } from "@mee9/shared";
import { AlertTriangle, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardsProps {
  data?: AdminOverviewResponse;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
}

function DeltaBadge({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="text-xs text-slate-400">No baseline</span>;
  }

  const isPositive = delta >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        isPositive
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700",
      )}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      {isPositive ? "+" : ""}
      {delta}%
    </span>
  );
}

function formatMetric(metric: KpiMetric, suffix = "") {
  return `${metric.value.toLocaleString()}${suffix}`;
}

export function KpiCards({
  data,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: KpiCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-4 w-16 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-900">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <div>
              <p className="text-sm font-semibold">Failed to load KPI metrics</p>
              <p className="text-xs text-red-700">
                {errorMessage ?? "Unable to reach admin overview endpoint."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: "Daily Lookups",
      value: formatMetric(data.kpis.dailyLookups),
      delta: data.kpis.dailyLookups.deltaPercent,
      hint: `vs ${data.kpis.dailyLookups.previousValue.toLocaleString()} prev 24h`,
    },
    {
      label: "Cache Hit Rate",
      value: formatMetric(data.kpis.cacheHitRate, "%"),
      delta: data.kpis.cacheHitRate.deltaPercent,
      hint: `vs ${data.kpis.cacheHitRate.previousValue}% prev 24h`,
    },
    {
      label: "Auto-Detect Success",
      value: formatMetric(data.kpis.autoDetectSuccessRate, "%"),
      delta: data.kpis.autoDetectSuccessRate.deltaPercent,
      hint: `vs ${data.kpis.autoDetectSuccessRate.previousValue}% prev 24h`,
    },
    {
      label: "Remaining API Quota",
      value: formatMetric(data.kpis.remainingApiQuota),
      delta: data.kpis.remainingApiQuota.deltaPercent,
      hint: "Across active providers",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {card.label}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <DeltaBadge delta={card.delta} />
            <span className="truncate text-xs text-slate-400">{card.hint}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
