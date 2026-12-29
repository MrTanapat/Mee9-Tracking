"use client";

import { Suspense, useEffect, useState } from "react";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { WidgetErrorBoundary } from "@/components/error-boundary";
import { useAdminMe, useAdminOverview } from "@/features/admin/hooks";
import { KpiCards } from "@/features/admin/components/kpi-cards";
import { CacheQuotaPanel } from "@/features/admin/components/cache-quota-panel";
import { ParcelsTable } from "@/features/admin/components/parcels-table";

const SESSION_KEY = "mee9_admin_api_key";

function AdminDashboardContent() {
  const [adminKey, setAdminKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem(SESSION_KEY) ?? "";
    setAdminKey(saved);
    setHydrated(true);
  }, []);

  const meQuery = useAdminMe(adminKey);
  const overviewQuery = useAdminOverview(meQuery.data ? adminKey : "");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    window.sessionStorage.setItem(SESSION_KEY, trimmed);
    setAdminKey(trimmed);
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem(SESSION_KEY);
    setAdminKey("");
    setKeyInput("");
  };

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <div className="h-10 w-60 animate-pulse rounded bg-slate-200" />
      </main>
    );
  }

  if (!adminKey || meQuery.isError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <KeyRound className="h-5 w-5" />
            <h1 className="text-xl font-bold">Mee9 Admin Access</h1>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Enter your RBAC API key (<code>ADMIN_API_KEY</code>,{" "}
            <code>SUPPORT_API_KEY</code>, or <code>VIEWER_API_KEY</code>). Stored
            in sessionStorage for this tab only.
          </p>

          {meQuery.isError && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              Invalid API key or API server unreachable. Please try again.
            </p>
          )}

          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="x-admin-key"
            className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />

          <button
            type="submit"
            className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Sign in to Dashboard
          </button>
        </form>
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

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Mee9 Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Production MVP — Monitoring, Cache Ratio, Quotas &amp; Parcel Management
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
            <ShieldCheck className="h-3.5 w-3.5" />
            Role: {meQuery.data.role}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      {/* #1 KPI Cards with Delta — isolated by ErrorBoundary (#10) */}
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

      {/* #14 Cache Hit Ratio & Quota Bar — isolated by ErrorBoundary (#10) */}
      <WidgetErrorBoundary title="Cache & Quota Panel">
        <CacheQuotaPanel
          data={overviewQuery.data}
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />
      </WidgetErrorBoundary>

      {/* #2 Server-side Data Table + #11 URL State Sync — isolated by ErrorBoundary (#10) */}
      <WidgetErrorBoundary title="Parcels Data Table">
        <ParcelsTable adminKey={adminKey} role={meQuery.data.role} />
      </WidgetErrorBoundary>
    </main>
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
