"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { AdminProfileDto, AdminRole } from "@mee9/shared";
import {
  AlertTriangle,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import type { AdminCredential } from "../api";
import {
  useAdminUsers,
  useCreateAdminUser,
  useDeleteAdminUser,
  useUpdateAdminUser,
} from "../hooks";
import { AlertBox } from "./alert-box";
import { ConfirmDialog } from "./confirm-dialog";
import { cn } from "@/lib/utils";

interface UsersManagementProps {
  credential: AdminCredential;
  currentRole: AdminRole;
  currentUserId: string | null;
}

const ROLES: AdminRole[] = ["ADMIN", "SUPPORT", "VIEWER"];

const ROLE_STYLE: Record<AdminRole, string> = {
  ADMIN: "bg-emerald-50 text-emerald-800 border-emerald-200",
  SUPPORT: "bg-sky-50 text-sky-800 border-sky-200",
  VIEWER: "bg-slate-100 text-slate-700 border-[#e4e4e7]",
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function UsersManagement({
  credential,
  currentRole,
  currentUserId,
}: UsersManagementProps) {
  const isAdmin = currentRole === "ADMIN";
  const usersQuery = useAdminUsers(credential, isAdmin);
  const createMutation = useCreateAdminUser(credential);
  const updateMutation = useUpdateAdminUser(credential);
  const deleteMutation = useDeleteAdminUser(credential);

  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<AdminRole>("VIEWER");
  const [userToDelete, setUserToDelete] = useState<AdminProfileDto | null>(null);

  if (!isAdmin) {
    return (
      <AlertBox
        variant="info"
        title="หน้านี้สงวนสิทธิ์เฉพาะ ADMIN"
        description="คุณสามารถดูโปรไฟล์ของตัวเองได้ที่เมนูโปรไฟล์ แต่การเพิ่ม/แก้ไข/ลบสมาชิกต้องใช้สิทธิ์ระดับ ADMIN"
      />
    );
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(
      {
        email: newEmail.trim().toLowerCase(),
        name: newName.trim(),
        role: newRole,
      },
      {
        onSuccess: (created) => {
          toast.success(`เพิ่มผู้ใช้งาน ${created.email} แล้ว`);
          setCreateOpen(false);
          setNewEmail("");
          setNewName("");
          setNewRole("VIEWER");
        },
        onError: (err) => {
          toast.error("เพิ่มผู้ใช้งานไม่สำเร็จ", {
            description:
              err instanceof Error ? err.message : "กรุณาตรวจสอบข้อมูล",
          });
        },
      },
    );
  };

  const handleChangeRole = (user: AdminProfileDto, role: AdminRole) => {
    updateMutation.mutate(
      { id: user.id, input: { role } },
      {
        onSuccess: () => {
          toast.success(`เปลี่ยนสิทธิ์ ${user.name} เป็น ${role} แล้ว`);
        },
        onError: (err) => {
          toast.error("เปลี่ยนสิทธิ์ไม่สำเร็จ", {
            description:
              err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง",
          });
        },
      },
    );
  };

  const handleToggleActive = (user: AdminProfileDto) => {
    const nextActive = !user.isActive;
    updateMutation.mutate(
      { id: user.id, input: { isActive: nextActive } },
      {
        onSuccess: () => {
          toast.success(
            nextActive
              ? `เปิดใช้งานบัญชี ${user.email} แล้ว`
              : `ปิดใช้งานบัญชี ${user.email} แล้ว`,
          );
        },
        onError: (err) => {
          toast.error("อัปเดตสถานะไม่สำเร็จ", {
            description:
              err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง",
          });
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!userToDelete) return;
    const target = userToDelete;
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        toast.success(`ลบผู้ใช้งาน ${target.email} แล้ว`);
        setUserToDelete(null);
      },
      onError: (err) => {
        toast.error("ลบผู้ใช้งานไม่สำเร็จ", {
          description:
            err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง",
        });
      },
    });
  };

  return (
    <>
      <section className="rounded-lg border border-[#e4e4e7] bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-[#e4e4e7] px-4 py-3">
          <h2 className="text-sm font-medium text-slate-900">
            สมาชิก ({usersQuery.data?.total ?? 0})
          </h2>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
          >
            <UserPlus className="h-3.5 w-3.5" />
            เพิ่ม
          </button>
        </div>

        {usersQuery.isLoading ? (
          <div className="space-y-2.5 p-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-slate-100" />
            ))}
          </div>
        ) : usersQuery.isError ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <AlertTriangle className="h-7 w-7 text-rose-500" />
            <p className="mt-2 text-sm font-medium text-slate-900">
              โหลดรายชื่อผู้ใช้งานไม่สำเร็จ
            </p>
            <button
              type="button"
              onClick={() => void usersQuery.refetch()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#e4e4e7] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ลองใหม่
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#e4e4e7] bg-[#f8f9fa] text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">ผู้ใช้งาน</th>
                  <th className="px-4 py-2.5 font-medium">สิทธิ์ (Role)</th>
                  <th className="px-4 py-2.5 font-medium">สถานะ</th>
                  <th className="px-4 py-2.5 font-medium">เข้าสู่ระบบล่าสุด</th>
                  <th className="px-4 py-2.5 text-right font-medium">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f2]">
                {(usersQuery.data?.items ?? []).map((user) => {
                  const isSelf = currentUserId === user.id;
                  return (
                    <tr key={user.id} className="hover:bg-[#f8f9fa]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {user.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={user.avatarUrl}
                              alt={user.name}
                              className="h-8 w-8 rounded-full border border-[#e4e4e7] object-cover"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
                              {getInitials(user.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-900">
                              {user.name}
                              {isSelf && (
                                <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  คุณ
                                </span>
                              )}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={user.role}
                          disabled={updateMutation.isPending}
                          onChange={(e) =>
                            handleChangeRole(user, e.target.value as AdminRole)
                          }
                          aria-label={`เปลี่ยนสิทธิ์ของ ${user.email}`}
                          className={cn(
                            "rounded-md border px-2 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40",
                            ROLE_STYLE[user.role],
                          )}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isSelf || updateMutation.isPending}
                          onClick={() => handleToggleActive(user)}
                          className={cn(
                            "inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium disabled:opacity-50",
                            user.isActive
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                          )}
                        >
                          {user.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                        {user.lastLoginAt
                          ? new Date(user.lastLoginAt).toLocaleString("th-TH")
                          : "ยังไม่เคยเข้าใช้"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isSelf || deleteMutation.isPending}
                          onClick={() => setUserToDelete(user)}
                          title="ลบผู้ใช้งาน"
                          aria-label="ลบผู้ใช้งาน"
                          className="rounded-md border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add User Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-xl border border-[#e4e4e7] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  เพิ่มผู้ดูแลระบบใหม่
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  อีเมล Google Account
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="member@gmail.com"
                  className="mt-1 w-full rounded-md border border-[#e4e4e7] px-3 py-2 text-sm focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  ชื่อแสดงผล
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="เช่น Somchai (Support)"
                  className="mt-1 w-full rounded-md border border-[#e4e4e7] px-3 py-2 text-sm focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  สิทธิ์ (Role)
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                  className="mt-1 w-full rounded-md border border-[#e4e4e7] bg-white px-3 py-2 text-sm focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md border border-[#e4e4e7] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {createMutation.isPending ? "กำลังเพิ่ม..." : "เพิ่มผู้ใช้งาน"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(userToDelete)}
        destructive
        title="ยืนยันการลบผู้ใช้งาน"
        description={
          userToDelete
            ? `ต้องการลบสิทธิ์การเข้าถึงของ ${userToDelete.name} (${userToDelete.email}) ออกจาก Mee9 Admin หรือไม่`
            : ""
        }
        confirmLabel="ลบผู้ใช้งาน"
        cancelLabel="ยกเลิก"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setUserToDelete(null)}
      />
    </>
  );
}
