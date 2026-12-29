import type {
  AdminMeResponse,
  AdminOverviewResponse,
  AdminParcelListQuery,
  AdminParcelListResponse,
  AdminProfileDto,
  AdminUserListResponse,
  CreateAdminUserRequest,
  UpdateAdminUserRequest,
  UpdateMyProfileRequest,
} from "@mee9/shared";
import { apiRequest } from "@/lib/api-client";

export type AdminCredential =
  | { type: "bearer"; token: string }
  | { type: "apiKey"; key: string };

function authHeaders(credential: AdminCredential): HeadersInit {
  if (credential.type === "bearer") {
    return { Authorization: `Bearer ${credential.token}` };
  }
  return { "x-admin-key": credential.key };
}

export async function fetchAdminMe(
  credential: AdminCredential,
): Promise<AdminMeResponse> {
  return apiRequest<AdminMeResponse>("/api/v1/admin/me", {
    headers: authHeaders(credential),
  });
}

export async function updateMyProfile(
  credential: AdminCredential,
  input: UpdateMyProfileRequest,
): Promise<AdminProfileDto> {
  return apiRequest<AdminProfileDto>("/api/v1/admin/profile", {
    method: "PATCH",
    headers: authHeaders(credential),
    body: JSON.stringify(input),
  });
}

export async function fetchAdminOverview(
  credential: AdminCredential,
): Promise<AdminOverviewResponse> {
  return apiRequest<AdminOverviewResponse>("/api/v1/admin/overview", {
    headers: authHeaders(credential),
  });
}

export async function fetchAdminParcels(
  credential: AdminCredential,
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
      headers: authHeaders(credential),
    },
  );
}

export async function deleteAdminParcel(
  credential: AdminCredential,
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/v1/admin/parcels/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: authHeaders(credential),
    },
  );
}

// ---- User Management ----

export async function fetchAdminUsers(
  credential: AdminCredential,
): Promise<AdminUserListResponse> {
  return apiRequest<AdminUserListResponse>("/api/v1/admin/users", {
    headers: authHeaders(credential),
  });
}

export async function createAdminUser(
  credential: AdminCredential,
  input: CreateAdminUserRequest,
): Promise<AdminProfileDto> {
  return apiRequest<AdminProfileDto>("/api/v1/admin/users", {
    method: "POST",
    headers: authHeaders(credential),
    body: JSON.stringify(input),
  });
}

export async function updateAdminUser(
  credential: AdminCredential,
  id: string,
  input: UpdateAdminUserRequest,
): Promise<AdminProfileDto> {
  return apiRequest<AdminProfileDto>(
    `/api/v1/admin/users/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: authHeaders(credential),
      body: JSON.stringify(input),
    },
  );
}

export async function deleteAdminUser(
  credential: AdminCredential,
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/v1/admin/users/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: authHeaders(credential),
    },
  );
}
