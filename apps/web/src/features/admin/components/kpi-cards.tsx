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

function DeltaBadge({
  delta,
  previousValue,
}: {
  delta: number | null;
  previousValue: number;
}) {
  if (delta === null) return null;

  const isPositive = delta >= 0;
  return (
    <span
      title={`ก่อนหน้า: ${previousValue.toLocaleString()}`}
      className="inline-flex items-center gap-1 text-[11px] tabular-nums"
    >
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium",
          isPositive
            ? "bg-emerald-50 text-emerald-700"
            : "bg-rose-50 text-rose-700",
        )}
      >
        {isPositive ? (
          <TrendingUp className="h-3 w-3" strokeWidth={1.5} />
        ) : (
          <TrendingDown className="h-3 w-3" strokeWidth={1.5} />
        )}
        {isPositive ? "+" : ""}
        {delta}%
      </span>
      <span className="text-slate-400">vs 24h</span>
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
      <div className="grid grid-cols-2 divide-x divide-y divide-[#e4e4e7] overflow-hidden rounded-xl border border-[#e4e4e7] bg-white lg:grid-cols-4 lg:divide-y-0">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="p-4 sm:p-5">
            <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-7 w-16 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50/70 px-4 py-3 text-rose-900">
        <div className="flex items-center gap-2 text-xs font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span title={errorMessage}>โหลด KPI ไม่สำเร็จ</span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          aria-label="ลองใหม่"
          className="rounded-md border border-rose-300 bg-white p-1.5 text-rose-700 hover:bg-rose-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const metrics = [
    {
      label: "ค้นหา (24h)",
      value: formatMetric(data.kpis.dailyLookups),
      delta: data.kpis.dailyLookups.deltaPercent,
      previous: data.kpis.dailyLookups.previousValue,
    },
    {
      label: "Cache Hit",
      value: formatMetric(data.kpis.cacheHitRate, "%"),
      delta: data.kpis.cacheHitRate.deltaPercent,
      previous: data.kpis.cacheHitRate.previousValue,
    },
    {
      label: "Auto-Detect",
      value: formatMetric(data.kpis.autoDetectSuccessRate, "%"),
      delta: data.kpis.autoDetectSuccessRate.deltaPercent,
      previous: data.kpis.autoDetectSuccessRate.previousValue,
    },
    {
      label: "Quota คงเหลือ",
      value: formatMetric(data.kpis.remainingApiQuota),
      delta: data.kpis.remainingApiQuota.deltaPercent,
      previous: data.kpis.remainingApiQuota.previousValue,
    },
  ];

  return (
    <section
      aria-label="KPI"
      className="grid grid-cols-2 divide-x divide-y divide-[#e4e4e7] overflow-hidden rounded-xl border border-[#e4e4e7] bg-white lg:grid-cols-4 lg:divide-y-0"
    >
      {metrics.map((item) => (
        <div key={item.label} className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">{item.label}</p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {item.value}
            </p>
            <DeltaBadge delta={item.delta} previousValue={item.previous} />
          </div>
        </div>
      ))}
    </section>
  );
}
