"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type {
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
import { useAdminParcels, useDeleteAdminParcel } from "../hooks";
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

const STATUS_BADGE: Record<ParcelStatus, string> = {
  INFO_RECEIVED: "bg-slate-100 text-slate-700",
  IN_TRANSIT: "bg-sky-100 text-sky-800",
  OUT_FOR_DELIVERY: "bg-indigo-100 text-indigo-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  EXCEPTION: "bg-rose-100 text-rose-800",
  UNKNOWN: "bg-amber-100 text-amber-800",
};

interface ParcelsTableProps {
  adminKey: string;
  role: AdminRole;
}

export function ParcelsTable({ adminKey, role }: ParcelsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read filters/sort/page from URL Query Params (#11 URL State Sync)
  const search = searchParams.get("search") ?? "";
  const carrier = (searchParams.get("carrier") ?? "") as CarrierCode | "";
  const status = (searchParams.get("status") ?? "") as ParcelStatus | "";
  const sort = (searchParams.get("sort") ?? "lastSyncedAt") as AdminParcelSortField;
  const order = (searchParams.get("order") ?? "desc") as SortOrder;
  const page = Math.max(Number(searchParams.get("page") ?? "1") || 1, 1);

  const [searchInput, setSearchInput] = useState(search);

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
    useAdminParcels(adminKey, {
      search: search || undefined,
      carrier: carrier || undefined,
      status: status || undefined,
      sort,
      order,
      page,
      pageSize: 10,
    });

  const deleteMutation = useDeleteAdminParcel(adminKey);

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
  };

  const canDelete = role === "ADMIN";

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tracking number..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={carrier}
            onChange={(e) =>
              updateUrl({ carrier: e.target.value || null, page: "1" })
            }
            aria-label="Filter by carrier"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Carriers</option>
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
            aria-label="Filter by status"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {(search || carrier || status) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table Content States (#9) */}
      {isLoading ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center p-10 text-center">
          <AlertTriangle className="h-8 w-8 text-rose-500" />
          <p className="mt-2 text-sm font-semibold text-slate-900">
            Failed to load parcels
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {error instanceof Error ? error.message : "Unknown error"}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <Inbox className="h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-900">
            No parcels found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try adjusting your search or filters, or run database seed to add sample records.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("trackingNumber")}
                    className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                  >
                    Tracking Number
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">Carrier</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("currentStatus")}
                    className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                  >
                    Status
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">Events</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("lastSyncedAt")}
                    className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                  >
                    Last Synced
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                {canDelete && (
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((parcel) => (
                <tr
                  key={parcel.id}
                  className={cn(
                    "hover:bg-slate-50",
                    isFetching && "opacity-70 transition-opacity",
                  )}
                >
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                    {parcel.trackingNumber}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {parcel.carrierCode}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        STATUS_BADGE[parcel.currentStatus],
                      )}
                    >
                      {parcel.currentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {parcel.eventCount}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(parcel.lastSyncedAt).toLocaleString("th-TH")}
                  </td>
                  {canDelete && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(parcel.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        title="Delete cached parcel"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Purge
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
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{data.pagination.page}</strong> of{" "}
            <strong>{Math.max(data.pagination.totalPages, 1)}</strong> (
            {data.pagination.totalItems} parcels)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => updateUrl({ page: String(page - 1) })}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= data.pagination.totalPages}
              onClick={() => updateUrl({ page: String(page + 1) })}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
