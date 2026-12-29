"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminParcelListQuery } from "@mee9/shared";
import {
  deleteAdminParcel,
  fetchAdminMe,
  fetchAdminOverview,
  fetchAdminParcels,
} from "./api";

export function useAdminMe(adminKey: string) {
  return useQuery({
    queryKey: ["admin", "me", adminKey],
    queryFn: () => fetchAdminMe(adminKey),
    enabled: Boolean(adminKey),
    retry: false,
  });
}

export function useAdminOverview(adminKey: string) {
  return useQuery({
    queryKey: ["admin", "overview", adminKey],
    queryFn: () => fetchAdminOverview(adminKey),
    enabled: Boolean(adminKey),
  });
}

export function useAdminParcels(
  adminKey: string,
  query: Partial<AdminParcelListQuery>,
) {
  return useQuery({
    queryKey: ["admin", "parcels", adminKey, query],
    queryFn: () => fetchAdminParcels(adminKey, query),
    enabled: Boolean(adminKey),
    placeholderData: (prev) => prev,
  });
}

export function useDeleteAdminParcel(adminKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminParcel(adminKey, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "parcels"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
  });
}
