"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Box, KeyRound } from "lucide-react";
import { WidgetErrorBoundary } from "@/components/error-boundary";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import type { AdminCredential } from "@/features/admin/api";
import { useAdminMe, useAdminOverview } from "@/features/admin/hooks";
import {
  AdminShell,
  type AdminNotification,
  type AdminSection,
} from "@/features/admin/components/admin-shell";
import { AlertBox } from "@/features/admin/components/alert-box";
import { KpiCards } from "@/features/admin/components/kpi-cards";
import { CacheQuotaPanel } from "@/features/admin/components/cache-quota-panel";
import { ParcelsTable } from "@/features/admin/components/parcels-table";
import { ProfileView } from "@/features/admin/components/profile-view";
import { UsersManagement } from "@/features/admin/components/users-management";

const SESSION_KEY = "mee9_admin_api_key";

const SECTION_HEADINGS: Record<AdminSection, string> = {
  overview: "ภาพรวม",
  parcels: "พัสดุ",
  quotas: "โควต้า & Cache",
  users: "ผู้ใช้งาน",
  profile: "โปรไฟล์",
};

function AdminDashboardContent() {
  const queryClient = useQueryClient();
  const [credential, setCredential] = useState<AdminCredential | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [showDevKeyForm, setShowDevKeyForm] = useState(!isSupabaseConfigured);
  const [hydrated, setHydrated] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [ssoLoading, setSsoLoading] = useState(false);
  const warnedQuotaRef = useRef(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let unsubscribe: (() => void) | undefined;

    async function bootstrapAuth() {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          setCredential({ type: "bearer", token: data.session.access_token });
          setHydrated(true);
        } else {
          const savedKey = window.sessionStorage.getItem(SESSION_KEY);
          if (savedKey) {
            setCredential({ type: "apiKey", key: savedKey });
          }
          setHydrated(true);
        }

        const listener = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.access_token) {
            setCredential({ type: "bearer", token: session.access_token });
          }
        });
        unsubscribe = () => listener.data.subscription.unsubscribe();
        return;
      }

      const savedKey = window.sessionStorage.getItem(SESSION_KEY);
      if (savedKey) {
        setCredential({ type: "apiKey", key: savedKey });
      }
      setHydrated(true);
    }

    void bootstrapAuth();
    return () => unsubscribe?.();
  }, []);

  const meQuery = useAdminMe(credential);
  const overviewQuery = useAdminOverview(meQuery.data ? credential : null);

  const lowQuotaProviders = useMemo(
    () => (overviewQuery.data?.quotas ?? []).filter((q) => q.isLowQuota),
    [overviewQuery.data?.quotas],
  );

  useEffect(() => {
    if (lowQuotaProviders.length > 0 && !warnedQuotaRef.current) {
      warnedQuotaRef.current = true;
      toast.warning("แจ้งเตือนโควต้า API ใกล้เต็ม", {
        description: `Provider ที่ใช้เกิน 80%: ${lowQuotaProviders.map((q) => `${q.providerName} (${q.usagePercent}%)`).join(", ")}`,
      });
    }
  }, [lowQuotaProviders]);

  const notifications: AdminNotification[] = useMemo(() => {
    const items: AdminNotification[] = [];
    for (const q of lowQuotaProviders) {
      items.push({
        id: `quota-${q.providerName}`,
        level: q.usagePercent >= 90 ? "error" : "warning",
        title: `${q.providerName} ใช้โควต้าไป ${q.usagePercent}%`,
        description: `เหลืออีก ${q.remaining.toLocaleString()} / ${q.monthlyLimit.toLocaleString()} calls ในเดือนนี้`,
      });
    }
    if (meQuery.data && meQuery.data.role !== "ADMIN") {
      items.push({
        id: "rbac-readonly",
        level: "info",
        title: `สิทธิ์ปัจจุบัน: ${meQuery.data.role}`,
        description: "บางการทำงาน (เช่น ลบแคช / จัดการผู้ใช้) สงวนสิทธิ์เฉพาะ ADMIN เท่านั้น",
      });
    }
    return items;
  }, [lowQuotaProviders, meQuery.data]);

  const handleGoogleLogin = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast.error("ยังไม่ได้ตั้งค่า Supabase Auth", {
        description:
          "กรุณาเพิ่ม NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY ใน apps/web/.env.local",
      });
      return;
    }

    setSsoLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/admin`,
      },
    });
    if (error) {
      setSsoLoading(false);
      toast.error("เชื่อมต่อ Google SSO ไม่สำเร็จ", {
        description: error.message,
      });
    }
  };

  const handleDevKeyLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) {
      toast.error("กรุณากรอก API Key ก่อนเข้าสู่ระบบ");
      return;
    }
    warnedQuotaRef.current = false;
    window.sessionStorage.setItem(SESSION_KEY, trimmed);
    setCredential({ type: "apiKey", key: trimmed });
  };

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    window.sessionStorage.removeItem(SESSION_KEY);
    setCredential(null);
    setKeyInput("");
    warnedQuotaRef.current = false;
    toast.success("ออกจากระบบ Admin เรียบร้อย");
  };

  const handleRefresh = async () => {
    try {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("อัปเดตข้อมูล Dashboard ล่าสุดแล้ว");
    } catch {
      toast.error("ไม่สามารถรีเฟรชข้อมูลได้");
    }
  };

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <div className="h-10 w-60 animate-pulse rounded bg-slate-200" />
      </main>
    );
  }

  if (!credential || meQuery.isError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f9fa] p-4 sm:p-6">
        <div className="w-full max-w-md rounded-xl border border-[#e4e4e7] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3ecf8e]/20 text-emerald-700">
              <Box className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Mee9 Admin
            </h1>
          </div>

          {meQuery.isError && (
            <AlertBox
              variant="error"
              title="เข้าสู่ระบบไม่สำเร็จ"
              description={
                meQuery.error instanceof Error
                  ? meQuery.error.message
                  : "บัญชีนี้ยังไม่ได้รับอนุญาตหรือ API Key ไม่ถูกต้อง"
              }
              className="mt-4"
            />
          )}

          <button
            type="button"
            disabled={ssoLoading || !isSupabaseConfigured}
            onClick={() => void handleGoogleLogin()}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#e4e4e7] bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {ssoLoading ? "กำลังเชื่อมต่อ Google..." : "เข้าสู่ระบบด้วย Google"}
          </button>

          {!isSupabaseConfigured && (
            <AlertBox
              variant="warning"
              title="ยังไม่ได้ตั้งค่า Google SSO"
              description="เพิ่ม NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY ใน apps/web/.env.local และเปิด Google Provider ใน Supabase Dashboard"
              className="mt-3"
            />
          )}

          <div className="mt-5 border-t border-[#f0f0f2] pt-4">
            <button
              type="button"
              onClick={() => setShowDevKeyForm((prev) => !prev)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              {showDevKeyForm
                ? "ซ่อนการเข้าด้วย Dev API Key"
                : "เข้าสู่ระบบด้วย Dev API Key (สำหรับทดสอบ)"}
            </button>

            {showDevKeyForm && (
              <form onSubmit={handleDevKeyLogin} className="mt-3 space-y-2.5">
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="กรอก x-admin-key"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  เข้าด้วย API Key
                </button>
              </form>
            )}
          </div>

          {credential && meQuery.isError && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-3 w-full text-center text-xs text-slate-500 hover:text-slate-800"
            >
              ออกจากบัญชีปัจจุบันแล้วลองใหม่
            </button>
          )}
        </div>
      </main>
    );
  }

  if (meQuery.isLoading || !meQuery.data) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="h-10 w-64 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      </main>
    );
  }

  const heading = SECTION_HEADINGS[activeSection];

  return (
    <AdminShell
      role={meQuery.data.role}
      profile={meQuery.data.profile}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      notifications={notifications}
      isRefreshing={overviewQuery.isFetching}
      onRefresh={() => void handleRefresh()}
      onSignOut={() => void handleLogout()}
    >
      {lowQuotaProviders.length > 0 && (
        <AlertBox
          variant="warning"
          dismissible
          title={`โควต้าใกล้เต็ม: ${lowQuotaProviders.map((q) => `${q.providerName} ${q.usagePercent}%`).join(", ")}`}
        />
      )}

      <h1 className="text-xl font-semibold tracking-tight text-slate-900">
        {heading}
      </h1>

      {activeSection === "overview" && (
        <>
          <WidgetErrorBoundary title="KPI Metrics">
            <KpiCards
              data={overviewQuery.data}
              isLoading={overviewQuery.isLoading}
              isError={overviewQuery.isError}
              errorMessage={
                overviewQuery.error instanceof Error
                  ? overviewQuery.error.message
                  : undefined
              }
              onRetry={() => void overviewQuery.refetch()}
            />
          </WidgetErrorBoundary>

          <WidgetErrorBoundary title="Cache & Quota Panel">
            <CacheQuotaPanel
              data={overviewQuery.data}
              isLoading={overviewQuery.isLoading}
              isError={overviewQuery.isError}
            />
          </WidgetErrorBoundary>

          <WidgetErrorBoundary title="Parcels Data Table">
            <ParcelsTable credential={credential} role={meQuery.data.role} />
          </WidgetErrorBoundary>
        </>
      )}

      {activeSection === "parcels" && (
        <WidgetErrorBoundary title="Parcels Data Table">
          <ParcelsTable credential={credential} role={meQuery.data.role} />
        </WidgetErrorBoundary>
      )}

      {activeSection === "quotas" && (
        <WidgetErrorBoundary title="Cache & Quota Panel">
          <CacheQuotaPanel
            data={overviewQuery.data}
            isLoading={overviewQuery.isLoading}
            isError={overviewQuery.isError}
          />
        </WidgetErrorBoundary>
      )}

      {activeSection === "users" && (
        <WidgetErrorBoundary title="Users Management">
          <UsersManagement
            credential={credential}
            currentRole={meQuery.data.role}
            currentUserId={meQuery.data.profile?.id ?? null}
          />
        </WidgetErrorBoundary>
      )}

      {activeSection === "profile" && (
        <WidgetErrorBoundary title="Admin Profile">
          <ProfileView credential={credential} me={meQuery.data} />
        </WidgetErrorBoundary>
      )}
    </AdminShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl p-6">
          <div className="h-10 w-60 animate-pulse rounded bg-slate-200" />
        </main>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
