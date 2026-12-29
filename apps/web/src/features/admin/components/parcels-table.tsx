"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type {
  AdminParcelRow,
  AdminParcelSortField,
  AdminRole,
  CarrierCode,
  ParcelStatus,
  SortOrder,
} from "@mee9/shared";
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import type { AdminCredential } from "../api";
import { useAdminParcels, useDeleteAdminParcel } from "../hooks";
import { ConfirmDialog } from "./confirm-dialog";
import { cn } from "@/lib/utils";

const CARRIERS: CarrierCode[] = [
  "THAILAND_POST",
  "FLASH",
  "SPX",
  "JNT",
  "KEX",
  "UNKNOWN",
];

const STATUSES: ParcelStatus[] = [
  "INFO_RECEIVED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "EXCEPTION",
  "UNKNOWN",
];

const STATUS_LABEL: Record<ParcelStatus, string> = {
  INFO_RECEIVED: "รับข้อมูลแล้ว",
  IN_TRANSIT: "กำลังขนส่ง",
  OUT_FOR_DELIVERY: "กำลังนำจ่าย",
  DELIVERED: "นำจ่ายสำเร็จ",
  EXCEPTION: "มีปัญหาการส่ง",
  UNKNOWN: "ไม่ทราบสถานะ",
};

const STATUS_BADGE: Record<ParcelStatus, string> = {
  INFO_RECEIVED: "bg-slate-100 text-slate-700",
  IN_TRANSIT: "bg-sky-50 text-sky-700",
  OUT_FOR_DELIVERY: "bg-indigo-50 text-indigo-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  EXCEPTION: "bg-rose-50 text-rose-700",
  UNKNOWN: "bg-amber-50 text-amber-800",
};

interface ParcelsTableProps {
  credential: AdminCredential;
  role: AdminRole;
}

export function ParcelsTable({ credential, role }: ParcelsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Sync filters/sort/page with URL Query Params (#11)
  const search = searchParams.get("search") ?? "";
  const carrier = (searchParams.get("carrier") ?? "") as CarrierCode | "";
  const status = (searchParams.get("status") ?? "") as ParcelStatus | "";
  const sort = (searchParams.get("sort") ?? "lastSyncedAt") as AdminParcelSortField;
  const order = (searchParams.get("order") ?? "desc") as SortOrder;
  const page = Math.max(Number(searchParams.get("page") ?? "1") || 1, 1);

  const [searchInput, setSearchInput] = useState(search);
  const [parcelToPurge, setParcelToPurge] = useState<AdminParcelRow | null>(null);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const updateUrl = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminParcels(credential, {
      search: search || undefined,
      carrier: carrier || undefined,
      status: status || undefined,
      sort,
      order,
      page,
      pageSize: 10,
    });

  const deleteMutation = useDeleteAdminParcel(credential);

  const toggleSort = (field: AdminParcelSortField) => {
    const nextOrder: SortOrder =
      sort === field && order === "desc" ? "asc" : "desc";
    updateUrl({ sort: field, order: nextOrder, page: "1" });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ search: searchInput.trim() || null, page: "1" });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
    toast.info("ล้างตัวกรองแล้ว");
  };

  const handleConfirmPurge = () => {
    if (!parcelToPurge) return;
    const target = parcelToPurge;
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        toast.success(`ลบแคช ${target.trackingNumber} แล้ว`);
        setParcelToPurge(null);
      },
      onError: (err) => {
        toast.error("ลบแคชไม่สำเร็จ", {
          description: err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง",
        });
      },
    });
  };

  const canDelete = role === "ADMIN";

  return (
    <>
      <section className="rounded-lg border border-[#e4e4e7] bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[#e4e4e7] p-4 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleSearchSubmit} className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ค้นหาเลขพัสดุ..."
              className="w-full rounded-md border border-[#e4e4e7] bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={carrier}
              onChange={(e) =>
                updateUrl({ carrier: e.target.value || null, page: "1" })
              }
              aria-label="กรองตามขนส่ง"
              className="rounded-md border border-[#e4e4e7] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
            >
              <option value="">ทุกขนส่ง</option>
              {CARRIERS.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) =>
                updateUrl({ status: e.target.value || null, page: "1" })
              }
              aria-label="กรองตามสถานะ"
              className="rounded-md border border-[#e4e4e7] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
            >
              <option value="">ทุกสถานะ</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABEL[st]}
                </option>
              ))}
            </select>

            {(search || carrier || status) && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="ล้างตัวกรอง"
                aria-label="ล้างตัวกรอง"
                className="rounded-md border border-[#e4e4e7] p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Table Content States (#9) */}
        {isLoading ? (
          <div className="space-y-2.5 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-slate-100" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <AlertTriangle className="h-7 w-7 text-rose-500" />
            <p className="mt-2 text-sm font-medium text-slate-900">
              โหลดรายการพัสดุไม่สำเร็จ
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {error instanceof Error ? error.message : "กรุณาตรวจสอบการเชื่อมต่อ API"}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#e4e4e7] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ลองใหม่
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Inbox className="h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-900">
              ไม่พบรายการพัสดุที่ตรงเงื่อนไข
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              ลองล้างตัวกรองหรือค้นหาด้วยเลขพัสดุอื่น หากฐานข้อมูลยังว่างให้รัน{" "}
              <code>pnpm db:seed</code>
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#e4e4e7] bg-[#f8f9fa] text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("trackingNumber")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                    >
                      เลขพัสดุ
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 font-medium">ขนส่ง</th>
                  <th className="px-4 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("currentStatus")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                    >
                      สถานะ
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 font-medium">เหตุการณ์</th>
                  <th className="px-4 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("lastSyncedAt")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                    >
                      ซิงก์ล่าสุด
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  {canDelete && (
                    <th className="px-4 py-2.5 text-right font-medium">จัดการ</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f2]">
                {data.items.map((parcel) => (
                  <tr
                    key={parcel.id}
                    className={cn(
                      "hover:bg-[#f8f9fa]",
                      isFetching && "opacity-70",
                    )}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                      {parcel.trackingNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {parcel.carrierCode}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium",
                          STATUS_BADGE[parcel.currentStatus],
                        )}
                      >
                        {STATUS_LABEL[parcel.currentStatus]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {parcel.eventCount}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                      {new Date(parcel.lastSyncedAt).toLocaleString("th-TH")}
                    </td>
                    {canDelete && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => setParcelToPurge(parcel)}
                          title="ลบแคช"
                          aria-label="ลบแคช"
                          className="rounded-md border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {data && data.pagination.totalItems > 0 && (
          <div className="flex items-center justify-between border-t border-[#e4e4e7] px-4 py-2.5 text-xs text-slate-500">
            <span className="tabular-nums">
              {data.pagination.page} / {Math.max(data.pagination.totalPages, 1)}{" "}
              · {data.pagination.totalItems}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateUrl({ page: String(page - 1) })}
                aria-label="ก่อนหน้า"
                className="rounded-md border border-[#e4e4e7] p-1.5 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => updateUrl({ page: String(page + 1) })}
                aria-label="ถัดไป"
                className="rounded-md border border-[#e4e4e7] p-1.5 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(parcelToPurge)}
        destructive
        title="ยืนยันการลบแคชพัสดุ"
        description={
          parcelToPurge
            ? `ต้องการลบแคช ${parcelToPurge.trackingNumber} (${parcelToPurge.carrierCode}) และ timeline ออกจากฐานข้อมูลหรือไม่ ระบบจะดึงข้อมูลใหม่เมื่อมีผู้ค้นหาอีกครั้ง`
            : ""
        }
        confirmLabel="ลบแคช"
        cancelLabel="ยกเลิก"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmPurge}
        onCancel={() => setParcelToPurge(null)}
      />
    </>
  );
}
