"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { AdminMeResponse } from "@mee9/shared";
import { Mail, Save, ShieldCheck, UserCircle } from "lucide-react";
import type { AdminCredential } from "../api";
import { useUpdateMyProfile } from "../hooks";
import { AlertBox } from "./alert-box";

interface ProfileViewProps {
  credential: AdminCredential;
  me: AdminMeResponse;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileView({ credential, me }: ProfileViewProps) {
  const profile = me.profile;
  const [name, setName] = useState(profile?.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl ?? "");
  const updateMutation = useUpdateMyProfile(credential);

  useEffect(() => {
    setName(profile?.name ?? "");
    setAvatarUrl(profile?.avatarUrl ?? "");
  }, [profile?.name, profile?.avatarUrl]);

  if (!profile) {
    return (
      <AlertBox
        variant="info"
        title="กำลังใช้งานผ่าน Dev Fallback API Key"
        description="หน้าแก้ไขโปรไฟล์ใช้ได้เมื่อเข้าสู่ระบบผ่าน Google SSO เท่านั้น (เพื่อให้ผูกกับบัญชีผู้ดูแลระบบในฐานข้อมูล)"
      />
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("กรุณากรอกชื่อแสดงผล");
      return;
    }

    updateMutation.mutate(
      {
        name: trimmedName,
        avatarUrl: avatarUrl.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success("บันทึกโปรไฟล์แล้ว");
        },
        onError: (err) => {
          toast.error("บันทึกโปรไฟล์ไม่สำเร็จ", {
            description:
              err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง",
          });
        },
      },
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left summary card */}
      <section className="rounded-lg border border-[#e4e4e7] bg-white p-6">
        <div className="flex flex-col items-center text-center">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={profile.name}
              className="h-20 w-20 rounded-full border border-[#e4e4e7] object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-xl font-semibold text-emerald-700">
              {getInitials(profile.name) || <UserCircle className="h-10 w-10" />}
            </div>
          )}

          <h2 className="mt-4 text-base font-semibold text-slate-900">
            {profile.name}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Mail className="h-3.5 w-3.5" />
            {profile.email}
          </p>

          <span className="mt-3 inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            {profile.role}
          </span>
        </div>

        <dl className="mt-6 space-y-2.5 border-t border-[#f0f0f2] pt-4 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">วิธีเข้าสู่ระบบ</dt>
            <dd className="font-medium text-slate-800">Google SSO</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">เข้าสู่ระบบล่าสุด</dt>
            <dd className="font-medium text-slate-800 tabular-nums">
              {profile.lastLoginAt
                ? new Date(profile.lastLoginAt).toLocaleString("th-TH")
                : "-"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">เข้าร่วมเมื่อ</dt>
            <dd className="font-medium text-slate-800 tabular-nums">
              {new Date(profile.createdAt).toLocaleDateString("th-TH")}
            </dd>
          </div>
        </dl>
      </section>

      {/* Right edit form */}
      <section className="rounded-lg border border-[#e4e4e7] bg-white p-6 lg:col-span-2">
        <h2 className="text-sm font-semibold text-slate-900">แก้ไขโปรไฟล์</h2>
        <p className="mt-1 text-xs text-slate-500">
          อัปเดตชื่อที่แสดงและรูปโปรไฟล์สำหรับบัญชีผู้ดูแลระบบของคุณ
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="profile-email"
              className="block text-xs font-medium text-slate-700"
            >
              อีเมล (Google Account)
            </label>
            <input
              id="profile-email"
              type="email"
              value={profile.email}
              disabled
              className="mt-1.5 w-full rounded-md border border-[#e4e4e7] bg-[#f8f9fa] px-3 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-slate-700"
            >
              ชื่อแสดงผล
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น Tanapat (Admin)"
              className="mt-1.5 w-full rounded-md border border-[#e4e4e7] bg-white px-3 py-2 text-sm text-slate-900 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="profile-avatar"
              className="block text-xs font-medium text-slate-700"
            >
              ลิงก์รูปโปรไฟล์ (ไม่บังคับ)
            </label>
            <input
              id="profile-avatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-md border border-[#e4e4e7] bg-white px-3 py-2 text-sm text-slate-900 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {updateMutation.isPending ? "กำลังบันทึก..." : "บันทึกโปรไฟล์"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
