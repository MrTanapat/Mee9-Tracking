import type {
  AdminMeResponse,
  AdminOverviewResponse,
  AdminParcelListQuery,
  AdminParcelListResponse,
} from "@mee9/shared";
import { apiRequest } from "@/lib/api-client";

function adminHeaders(adminKey: string): HeadersInit {
  return { "x-admin-key": adminKey };
}

export async function fetchAdminMe(adminKey: string): Promise<AdminMeResponse> {
  return apiRequest<AdminMeResponse>("/api/v1/admin/me", {
    headers: adminHeaders(adminKey),
  });
}

export async function fetchAdminOverview(
  adminKey: string,
): Promise<AdminOverviewResponse> {
  return apiRequest<AdminOverviewResponse>("/api/v1/admin/overview", {
    headers: adminHeaders(adminKey),
  });
}

export async function fetchAdminParcels(
  adminKey: string,
  query: Partial<AdminParcelListQuery>,
): Promise<AdminParcelListResponse> {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.carrier) params.set("carrier", query.carrier);
  if (query.status) params.set("status", query.status);
  if (query.sort) params.set("sort", query.sort);
  if (query.order) params.set("order", query.order);
  if (query.page) params.set("page", String(query.page));
  if (query.pageSize) params.set("pageSize", String(query.pageSize));

  const qs = params.toString();
  return apiRequest<AdminParcelListResponse>(
    `/api/v1/admin/parcels${qs ? `?${qs}` : ""}`,
    {
      headers: adminHeaders(adminKey),
    },
  );
}

export async function deleteAdminParcel(
  adminKey: string,
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/v1/admin/parcels/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: adminHeaders(adminKey),
    },
  );
}
