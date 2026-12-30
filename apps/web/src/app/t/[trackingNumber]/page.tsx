import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Box } from "lucide-react";
import { fetchTrackingByNumber } from "@/features/tracking/api";
import {
  CARRIER_LABEL,
  STATUS_LABEL,
} from "@/features/tracking/tracking-status";
import { TrackingResult } from "@/features/tracking/components/tracking-result";

interface SharePageProps {
  params: Promise<{ trackingNumber: string }>;
}

async function loadParcel(trackingNumber: string) {
  try {
    return await fetchTrackingByNumber(decodeURIComponent(trackingNumber));
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: SharePageProps): Promise<Metadata> {
  const { trackingNumber } = await params;
  const decoded = decodeURIComponent(trackingNumber).toUpperCase();
  const parcel = await loadParcel(decoded);

  if (!parcel) {
    return {
      title: `${decoded} — Mee9`,
      description: `ค้นหาสถานะพัสดุ ${decoded} บน Mee9`,
    };
  }

  const statusText = STATUS_LABEL[parcel.currentStatus];
  const carrierText = CARRIER_LABEL[parcel.carrierCode];

  return {
    title: `${parcel.trackingNumber} (${statusText}) — Mee9`,
    description: `${carrierText} · ${parcel.events[0]?.description ?? statusText}`,
    openGraph: {
      title: `${parcel.trackingNumber} · ${statusText}`,
      description: `${carrierText} — ${parcel.events[0]?.description ?? statusText}`,
      type: "article",
    },
  };
}

export default async function ShareTrackingPage({ params }: SharePageProps) {
  const { trackingNumber } = await params;
  const decoded = decodeURIComponent(trackingNumber).toUpperCase();
  const parcel = await loadParcel(decoded);

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-900">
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
            href="/"
            className="inline-flex items-center gap-1 rounded-lg border border-[#e4e4e7] px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            ค้นหาใหม่
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {parcel ? (
          <TrackingResult parcel={parcel} />
        ) : (
          <div className="rounded-xl border border-[#e4e4e7] bg-white p-8 text-center">
            <h1 className="font-mono text-base font-medium text-slate-900">
              {decoded}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              ไม่พบข้อมูลพัสดุนี้ในตอนนี้
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700"
            >
              กลับไปค้นหาและเลือกขนส่งเอง
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
