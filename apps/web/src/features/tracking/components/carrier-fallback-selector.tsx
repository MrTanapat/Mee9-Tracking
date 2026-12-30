"use client";

import type { CarrierCode } from "@mee9/shared";
import { AlertCircle } from "lucide-react";
import {
  CARRIER_LABEL,
  SELECTABLE_CARRIERS,
} from "../tracking-status";
import { cn } from "@/lib/utils";

interface CarrierFallbackSelectorProps {
  trackingNumber: string;
  candidates: CarrierCode[];
  isLoading: boolean;
  onSelectCarrier: (carrier: Exclude<CarrierCode, "UNKNOWN">) => void;
}

export function CarrierFallbackSelector({
  trackingNumber,
  candidates,
  isLoading,
  onSelectCarrier,
}: CarrierFallbackSelectorProps) {
  const suggested = new Set(candidates);

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
          strokeWidth={1.5}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-amber-950">
            ไม่พบข้อมูลสำหรับ{" "}
            <span className="font-mono">{trackingNumber}</span>
          </p>
          <p className="mt-1 text-xs text-amber-900/80">
            เลือกขนส่งด้านล่างเพื่อลองค้นหาอีกครั้ง
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {SELECTABLE_CARRIERS.map((code) => {
              const isSuggested = suggested.has(code);
              return (
                <button
                  key={code}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onSelectCarrier(code)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:opacity-50",
                    isSuggested
                      ? "border-amber-400 bg-white text-amber-950 hover:bg-amber-100"
                      : "border-[#e4e4e7] bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  {CARRIER_LABEL[code]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
