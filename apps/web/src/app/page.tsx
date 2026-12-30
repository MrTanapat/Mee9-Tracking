"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type {
  CarrierCode,
  ParcelResponseDto,
  TrackingNotFoundResponse,
} from "@mee9/shared";
import {
  Box,
  Clock,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import {
  useTrackingHistory,
  useTrackingLookup,
} from "@/features/tracking/hooks";
import {
  CARRIER_LABEL,
  STATUS_BADGE,
  STATUS_LABEL,
} from "@/features/tracking/tracking-status";
import { TrackingResult } from "@/features/tracking/components/tracking-result";
import { CarrierFallbackSelector } from "@/features/tracking/components/carrier-fallback-selector";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ParcelResponseDto | null>(null);
  const [notFoundInfo, setNotFoundInfo] = useState<{
    trackingNumber: string;
    candidates: CarrierCode[];
  } | null>(null);

  const lookupMutation = useTrackingLookup();
  const { items: history, saveResult, removeItem, clearHistory } =
    useTrackingHistory();

  const runLookup = (
    rawNumber: string,
    options?: {
      carrierOverride?: Exclude<CarrierCode, "UNKNOWN">;
      forceRefresh?: boolean;
    },
  ) => {
    const cleaned = rawNumber.trim().replace(/\s+/g, "").toUpperCase();
    if (cleaned.length < 5) {
      toast.error("กรุณากรอกเลขพัสดุอย่างน้อย 5 ตัวอักษร");
      return;
    }

    setInput(cleaned);
    setNotFoundInfo(null);

    lookupMutation.mutate(
      {
        trackingNumber: cleaned,
        carrierOverride: options?.carrierOverride,
        forceRefresh: options?.forceRefresh ?? false,
      },
      {
        onSuccess: (parcel) => {
          setResult(parcel);
          setNotFoundInfo(null);
          saveResult(parcel);
          if (options?.forceRefresh) {
            toast.success(
              parcel.fromCache ? "ข้อมูลล่าสุดอยู่ในช่วง Cache" : "อัปเดตสถานะแล้ว",
            );
          }
        },
        onError: (err) => {
          setResult(null);
          if (err instanceof ApiClientError && err.status === 404) {
            const payload = err.payload as Partial<TrackingNotFoundResponse> | null;
            setNotFoundInfo({
              trackingNumber: cleaned,
              candidates: Array.isArray(payload?.candidates)
                ? payload.candidates
                : [],
            });
            return;
          }
          toast.error("ค้นหาไม่สำเร็จ", {
            description:
              err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง",
          });
        },
      },
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(input);
  };

  const handleClear = () => {
    setInput("");
    setResult(null);
    setNotFoundInfo(null);
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-900">
      {/* Quiet top bar */}
      <header className="border-b border-[#e4e4e7] bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Box className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <span className="text-sm font-medium tracking-tight text-slate-900">
              Mee9
            </span>
          </Link>

          <Link
            href="/admin"
            className="rounded-lg border border-[#e4e4e7] px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Admin
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
        {/* Focused single-input block */}
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl">
              เช็คพัสดุไทย
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              วางเลขพัสดุได้เลย ระบบแยกขนส่งให้อัตโนมัติ
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="เช่น EF582621152TH, TH01234567890A"
                aria-label="เลขพัสดุ"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-[#e4e4e7] bg-white py-2.5 pl-10 pr-10 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
              />
              {input && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="ล้างเลขพัสดุ"
                  className="absolute right-2.5 top-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={lookupMutation.isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:opacity-60"
            >
              {lookupMutation.isPending ? "กำลังค้นหา..." : "ค้นหา"}
            </button>
          </form>
        </section>

        {/* Loading skeleton */}
        {lookupMutation.isPending && (
          <div className="space-y-3 rounded-xl border border-[#e4e4e7] bg-white p-5">
            <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
            <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-20 w-full animate-pulse rounded bg-slate-100" />
          </div>
        )}

        {/* Result */}
        {!lookupMutation.isPending && result && (
          <TrackingResult
            parcel={result}
            isRefreshing={lookupMutation.isPending}
            onRefresh={() =>
              runLookup(result.trackingNumber, {
                carrierOverride:
                  result.carrierCode === "UNKNOWN"
                    ? undefined
                    : result.carrierCode,
                forceRefresh: true,
              })
            }
          />
        )}

        {/* Manual fallback */}
        {!lookupMutation.isPending && notFoundInfo && (
          <CarrierFallbackSelector
            trackingNumber={notFoundInfo.trackingNumber}
            candidates={notFoundInfo.candidates}
            isLoading={lookupMutation.isPending}
            onSelectCarrier={(carrier) =>
              runLookup(notFoundInfo.trackingNumber, {
                carrierOverride: carrier,
              })
            }
          />
        )}

        {/* Recent history from localStorage */}
        {history.length > 0 && (
          <section className="rounded-xl border border-[#e4e4e7] bg-white">
            <div className="flex items-center justify-between border-b border-[#f0f0f2] px-4 py-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.5} />
                ล่าสุด ({history.length})
              </div>
              <button
                type="button"
                onClick={clearHistory}
                title="ล้างประวัติ"
                aria-label="ล้างประวัติ"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
            <ul className="divide-y divide-[#f0f0f2]">
              {history.map((item) => (
                <li
                  key={item.trackingNumber}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#f8f9fa]"
                >
                  <button
                    type="button"
                    onClick={() => runLookup(item.trackingNumber)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="truncate font-mono text-xs font-medium text-slate-900">
                      {item.trackingNumber}
                    </span>
                    <span className="hidden text-xs text-slate-500 sm:inline">
                      {CARRIER_LABEL[item.carrierCode]}
                    </span>
                    <span
                      className={cn(
                        "ml-auto shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
                        STATUS_BADGE[item.currentStatus],
                      )}
                    >
                      {STATUS_LABEL[item.currentStatus]}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.trackingNumber)}
                    aria-label={`ลบ ${item.trackingNumber}`}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
