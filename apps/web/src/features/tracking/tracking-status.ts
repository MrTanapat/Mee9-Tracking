import type { CarrierCode, ParcelStatus } from "@mee9/shared";

export const STATUS_LABEL: Record<ParcelStatus, string> = {
  INFO_RECEIVED: "รับข้อมูลแล้ว",
  IN_TRANSIT: "กำลังขนส่ง",
  OUT_FOR_DELIVERY: "กำลังนำจ่าย",
  DELIVERED: "นำจ่ายสำเร็จ",
  EXCEPTION: "มีปัญหาการส่ง",
  UNKNOWN: "ไม่ทราบสถานะ",
};

export const STATUS_BADGE: Record<ParcelStatus, string> = {
  INFO_RECEIVED: "bg-slate-100 text-slate-700",
  IN_TRANSIT: "bg-sky-50 text-sky-700",
  OUT_FOR_DELIVERY: "bg-indigo-50 text-indigo-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  EXCEPTION: "bg-rose-50 text-rose-700",
  UNKNOWN: "bg-amber-50 text-amber-800",
};

export const CARRIER_LABEL: Record<CarrierCode, string> = {
  THAILAND_POST: "ไปรษณีย์ไทย",
  FLASH: "Flash Express",
  SPX: "SPX Express",
  JNT: "J&T Express",
  KEX: "KEX Express",
  UNKNOWN: "ไม่ระบุขนส่ง",
};

export const PROGRESS_STEPS: Array<{ status: ParcelStatus; label: string }> = [
  { status: "INFO_RECEIVED", label: "รับพัสดุ" },
  { status: "IN_TRANSIT", label: "ขนส่ง" },
  { status: "OUT_FOR_DELIVERY", label: "นำจ่าย" },
  { status: "DELIVERED", label: "สำเร็จ" },
];

export function getProgressIndex(status: ParcelStatus): number {
  const idx = PROGRESS_STEPS.findIndex((step) => step.status === status);
  return idx;
}

export const SELECTABLE_CARRIERS: Exclude<CarrierCode, "UNKNOWN">[] = [
  "THAILAND_POST",
  "FLASH",
  "SPX",
  "JNT",
  "KEX",
];
