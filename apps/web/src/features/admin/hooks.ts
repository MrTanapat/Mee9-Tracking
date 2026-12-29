"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminParcelListQuery,
  CreateAdminUserRequest,
  UpdateAdminUserRequest,
  UpdateMyProfileRequest,
} from "@mee9/shared";
import {
  createAdminUser,
  deleteAdminParcel,
  deleteAdminUser,
  fetchAdminMe,
  fetchAdminOverview,
  fetchAdminParcels,
  fetchAdminUsers,
  updateAdminUser,
  updateMyProfile,
  type AdminCredential,
} from "./api";

function credKey(credential: AdminCredential | null) {
  if (!credential) return "none";
  return credential.type === "bearer"
    ? `bearer:${credential.token.slice(-12)}`
    : `key:${credential.key.slice(-8)}`;
}

export function useAdminMe(credential: AdminCredential | null) {
  return useQuery({
    queryKey: ["admin", "me", credKey(credential)],
    queryFn: () => fetchAdminMe(credential!),
    enabled: Boolean(credential),
    retry: false,
  });
}

export function useAdminOverview(credential: AdminCredential | null) {
  return useQuery({
    queryKey: ["admin", "overview", credKey(credential)],
    queryFn: () => fetchAdminOverview(credential!),
    enabled: Boolean(credential),
  });
}

export function useAdminParcels(
  credential: AdminCredential | null,
  query: Partial<AdminParcelListQuery>,
) {
  return useQuery({
    queryKey: ["admin", "parcels", credKey(credential), query],
    queryFn: () => fetchAdminParcels(credential!, query),
    enabled: Boolean(credential),
    placeholderData: (prev) => prev,
  });
}

export function useDeleteAdminParcel(credential: AdminCredential | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminParcel(credential!, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "parcels"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
  });
}

export function useUpdateMyProfile(credential: AdminCredential | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMyProfileRequest) =>
      updateMyProfile(credential!, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useAdminUsers(
  credential: AdminCredential | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["admin", "users", credKey(credential)],
    queryFn: () => fetchAdminUsers(credential!),
    enabled: Boolean(credential) && enabled,
  });
}

export function useCreateAdminUser(credential: AdminCredential | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAdminUserRequest) =>
      createAdminUser(credential!, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useUpdateAdminUser(credential: AdminCredential | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAdminUserRequest }) =>
      updateAdminUser(credential!, id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
    },
  });
}

export function useDeleteAdminUser(credential: AdminCredential | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminUser(credential!, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}
