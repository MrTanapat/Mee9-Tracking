"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { AdminProfileDto, AdminRole } from "@mee9/shared";
import {
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pin,
  PinOff,
  RefreshCw,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AdminSection =
  | "overview"
  | "parcels"
  | "quotas"
  | "users"
  | "profile";

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  level: "warning" | "info" | "error";
}

interface AdminShellProps {
  role: AdminRole;
  profile: AdminProfileDto | null;
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  notifications: AdminNotification[];
  isRefreshing: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "ภาพรวม", icon: LayoutDashboard },
  { id: "parcels", label: "พัสดุ", icon: Package },
  { id: "quotas", label: "โควต้า", icon: Gauge },
  { id: "users", label: "ผู้ใช้งาน", icon: Users },
];

const SECTION_LABELS: Record<AdminSection, string> = {
  overview: "ภาพรวม",
  parcels: "พัสดุ",
  quotas: "โควต้า",
  users: "ผู้ใช้งาน",
  profile: "โปรไฟล์",
};

const ROLE_BADGE_STYLE: Record<AdminRole, string> = {
  ADMIN: "border-emerald-200 bg-emerald-50 text-emerald-800",
  SUPPORT: "border-sky-200 bg-sky-50 text-sky-800",
  VIEWER: "border-[#e4e4e7] bg-slate-100 text-slate-700",
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function AdminShell({
  role,
  profile,
  activeSection,
  onSelectSection,
  notifications,
  isRefreshing,
  onRefresh,
  onSignOut,
  children,
}: AdminShellProps) {
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isDesktopExpanded = sidebarPinned || sidebarHovered;

  const handleSelectNav = (id: AdminSection) => {
    onSelectSection(id);
    setSidebarPinned(true);
    setMobileMenuOpen(false);
  };

  const handleProfileMenuNav = (id: AdminSection) => {
    onSelectSection(id);
    setProfileOpen(false);
    setMobileMenuOpen(false);
  };

  const SidebarContent = ({
    expanded = true,
    isMobile = false,
  }: {
    expanded?: boolean;
    isMobile?: boolean;
  }) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#e4e4e7] px-3">
        <Link
          href="/admin"
          className="flex items-center gap-2.5 overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Box className="h-4 w-4" strokeWidth={1.5} />
          </div>
          {expanded && (
            <span className="whitespace-nowrap text-sm font-medium tracking-tight text-slate-900">
              Mee9
            </span>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
            aria-label="ปิดเมนู"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav aria-label="เมนูหลัก" className="flex-1 overflow-y-auto px-2 py-3">
        <div className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                title={!expanded ? item.label : undefined}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40",
                  isActive
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  !expanded && "justify-center px-0",
                )}
              >
                <Icon
                  strokeWidth={1.5}
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-emerald-700" : "text-slate-500",
                  )}
                />
                {expanded && (
                  <span className="truncate whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom pin control (Desktop only) */}
      {!isMobile && (
        <div className="shrink-0 border-t border-[#e4e4e7] p-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSidebarPinned((prev) => !prev);
              setSidebarHovered(false);
            }}
            className={cn(
              "flex w-full items-center justify-center rounded-lg border bg-white p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40",
              sidebarPinned
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-[#e4e4e7] text-slate-500 hover:bg-slate-50 hover:text-slate-900",
            )}
            title={sidebarPinned ? "ย่อแถบเมนู" : "ปักหมุดแถบเมนู"}
            aria-label={sidebarPinned ? "ย่อแถบเมนู" : "ปักหมุดแถบเมนู"}
          >
            {sidebarPinned ? (
              <PinOff className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Pin className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8f9fa] text-slate-900">
      {/* Desktop hover-to-expand + pin-on-click sidebar */}
      <div
        className={cn(
          "hidden shrink-0 transition-[width] duration-200 motion-reduce:transition-none lg:block",
          sidebarPinned ? "w-56" : "w-14",
        )}
      >
        <aside
          onMouseEnter={() => setSidebarHovered(true)}
          onMouseLeave={() => setSidebarHovered(false)}
          onClick={() => {
            if (!sidebarPinned) setSidebarPinned(true);
          }}
          className={cn(
            "fixed left-0 top-0 z-40 h-screen overflow-hidden border-r border-[#e4e4e7] bg-white transition-[width] duration-200 ease-out motion-reduce:transition-none",
            isDesktopExpanded ? "w-56" : "w-14",
            sidebarHovered && !sidebarPinned && "shadow-md",
          )}
        >
          <SidebarContent expanded={isDesktopExpanded} />
        </aside>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-60 border-r border-[#e4e4e7] bg-white shadow-xl">
            <SidebarContent expanded isMobile />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#e4e4e7] bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md border border-[#e4e4e7] p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500"
            >
              <span className="hidden sm:inline">Admin</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
              <span className="truncate text-sm font-semibold text-slate-900 sm:text-xs">
                {SECTION_LABELS[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="hidden h-2 w-2 rounded-full bg-emerald-500 sm:inline-block"
              title="API พร้อมใช้งาน"
            />

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="รีเฟรช"
              aria-label="รีเฟรช"
              className="rounded-md border border-[#e4e4e7] bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:opacity-60"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  isRefreshing && "animate-spin motion-reduce:animate-none",
                )}
              />
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                title="การแจ้งเตือน"
                aria-label="การแจ้งเตือน"
                className="relative rounded-md border border-[#e4e4e7] bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-medium text-white tabular-nums">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-[#e4e4e7] bg-white p-3 shadow-lg">
                    <div className="flex items-center justify-between border-b border-[#f0f0f2] pb-2">
                      <p className="text-xs font-semibold text-slate-900 tabular-nums">
                        แจ้งเตือน ({notifications.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="ปิด"
                        className="rounded p-0.5 text-slate-400 hover:bg-slate-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-5 text-center text-xs text-slate-400">
                        ไม่มีแจ้งเตือน
                      </p>
                    ) : (
                      <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
                        {notifications.map((notif) => (
                          <li
                            key={notif.id}
                            className={cn(
                              "rounded-md border px-2.5 py-2 text-xs",
                              notif.level === "error"
                                ? "border-rose-200 bg-rose-50 text-rose-900"
                                : notif.level === "warning"
                                  ? "border-amber-200 bg-amber-50 text-amber-900"
                                  : "border-sky-200 bg-sky-50 text-sky-900",
                            )}
                          >
                            <p className="font-medium">{notif.title}</p>
                            <p className="mt-0.5 opacity-85">
                              {notif.description}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="เมนูโปรไฟล์"
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-lg border border-[#e4e4e7] bg-white py-1 pl-1 pr-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
              >
                {profile?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="h-6 w-6 rounded-full border border-[#e4e4e7] object-cover"
                  />
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-[11px] font-medium text-emerald-700">
                    {profile?.name ? getInitials(profile.name) : role[0]}
                  </div>
                )}
                <span className="hidden max-w-32 truncate sm:inline">
                  {profile?.name ?? role}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.5} />
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 z-20 mt-2 w-60 rounded-lg border border-[#e4e4e7] bg-white p-1.5 shadow-lg"
                  >
                    <div className="border-b border-[#f0f0f2] px-2.5 py-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {profile?.name ?? "Admin Account"}
                      </p>
                      {profile?.email && (
                        <p className="truncate text-[11px] text-slate-500">
                          {profile.email}
                        </p>
                      )}
                      <span
                        className={cn(
                          "mt-1.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
                          ROLE_BADGE_STYLE[role],
                        )}
                      >
                        <ShieldCheck className="h-3 w-3" strokeWidth={1.5} />
                        {role}
                      </span>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleProfileMenuNav("profile")}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <UserCircle className="h-4 w-4 text-slate-500" />
                        โปรไฟล์ของฉัน
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleProfileMenuNav("users")}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Users className="h-4 w-4 text-slate-500" />
                        จัดการผู้ใช้งาน
                      </button>
                    </div>

                    <div className="border-t border-[#f0f0f2] pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          onSignOut();
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        ออกจากระบบ
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
