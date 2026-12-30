"use client";

import { toast } from "sonner";
import type { ParcelResponseDto } from "@mee9/shared";
import {
  AlertTriangle,
  Check,
  Database,
  Link2,
  MapPin,
  RefreshCw,
} from "lucide-react";
import {
  CARRIER_LABEL,
  PROGRESS_STEPS,
  STATUS_BADGE,
  STATUS_LABEL,
  getProgressIndex,
} from "../tracking-status";
import { cn } from "@/lib/utils";

interface TrackingResultProps {
  parcel: ParcelResponseDto;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

export function TrackingResult({
  parcel,
  isRefreshing = false,
  onRefresh,
}: TrackingResultProps) {
  const progressIndex = getProgressIndex(parcel.currentStatus);
  const isException = parcel.currentStatus === "EXCEPTION";

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/t/${encodeURIComponent(parcel.trackingNumber)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("คัดลอกลิงก์แล้ว");
    } catch {
      toast.error("คัดลอกลิงก์ไม่สำเร็จ");
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#e4e4e7] bg-white">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4e4e7] p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-lg font-semibold tracking-tight text-slate-900">
              {parcel.trackingNumber}
            </h2>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-xs font-medium",
                STATUS_BADGE[parcel.currentStatus],
              )}
            >
              {STATUS_LABEL[parcel.currentStatus]}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              {CARRIER_LABEL[parcel.carrierCode]}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Database className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.5} />
              {parcel.fromCache ? "Cache" : "Live"} ·{" "}
              {new Date(parcel.lastSyncedAt).toLocaleString("th-TH", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            title="คัดลอกลิงก์แชร์"
            aria-label="คัดลอกลิงก์แชร์"
            className="rounded-lg border border-[#e4e4e7] bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
          >
            <Link2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
          {onRefresh && (
            <button
              type="button"
              disabled={isRefreshing || parcel.isDelivered}
              onClick={onRefresh}
              title={
                parcel.isDelivered
                  ? "พัสดุนำจ่ายสำเร็จแล้ว"
                  : "รีเฟรชสถานะล่าสุด"
              }
              aria-label="รีเฟรชสถานะล่าสุด"
              className="rounded-lg border border-[#e4e4e7] bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  isRefreshing && "animate-spin motion-reduce:animate-none",
                )}
                strokeWidth={1.5}
              />
            </button>
          )}
        </div>
      </div>

      {/* Status progress rail */}
      <div className="border-b border-[#e4e4e7] bg-[#f8f9fa] px-5 py-4">
        {isException ? (
          <div className="flex items-center gap-2 text-xs font-medium text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>เกิดปัญหาในการจัดส่ง โปรดตรวจสอบรายละเอียดด้านล่าง</span>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {PROGRESS_STEPS.map((step, index) => {
              const reached = progressIndex >= index;
              const isCurrent = progressIndex === index;
              return (
                <div key={step.status} className="flex flex-col items-center gap-1.5">
                  <div className="flex w-full items-center">
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        index === 0
                          ? "bg-transparent"
                          : reached
                            ? "bg-emerald-500"
                            : "bg-slate-200",
                      )}
                    />
                    <div
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        reached
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white text-transparent",
                        isCurrent && "ring-4 ring-emerald-100",
                      )}
                    >
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </div>
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        index === PROGRESS_STEPS.length - 1
                          ? "bg-transparent"
                          : progressIndex > index
                            ? "bg-emerald-500"
                            : "bg-slate-200",
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[11px]",
                      isCurrent
                        ? "font-medium text-slate-900"
                        : reached
                          ? "text-slate-700"
                          : "text-slate-400",
                    )}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Chronological Timeline */}
      <div className="p-5">
        {parcel.events.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            ยังไม่มีประวัติการอัปเดตสถานะจากขนส่ง
          </p>
        ) : (
          <ol className="relative space-y-5 border-l border-[#e4e4e7] pl-5">
            {parcel.events.map((event, index) => {
              const isLatest = index === 0;
              return (
                <li key={event.id} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white",
                      isLatest
                        ? event.status === "EXCEPTION"
                          ? "bg-rose-500"
                          : "bg-emerald-500"
                        : "bg-slate-300",
                    )}
                  />
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <p
                      className={cn(
                        "text-sm",
                        isLatest
                          ? "font-medium text-slate-900"
                          : "text-slate-700",
                      )}
                    >
                      {event.description}
                    </p>
                    <time className="shrink-0 text-xs text-slate-400 tabular-nums">
                      {new Date(event.occurredAt).toLocaleString("th-TH", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>
                  {event.location && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                      {event.location}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
