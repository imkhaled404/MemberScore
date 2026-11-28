"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  PlusCircle,
  CheckSquare,
  BarChart3,
  Sliders,
  Users,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  Globe,
  UserCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useLocale } from "@/components/Providers";
import type { RoleCode } from "@prisma/client";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface DashboardShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    memberCode?: string | null;
    roles: RoleCode[];
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const { locale, setLocale, t } = useLocale();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const isAdmin = user.roles.includes("ADMIN");
  const isApprover =
    isAdmin ||
    user.roles.some((r) => ["DIRECTOR", "MODERATOR", "TREASURER", "ORGANIZER"].includes(r));

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : { notifications: [] }))
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const navItems = [
    { href: "/dashboard", label: t.myPerformance, icon: LayoutDashboard, show: true },
    { href: "/dashboard/submit", label: t.submitActivity, icon: PlusCircle, show: true },
    { href: "/dashboard/profile", label: locale === "bn" ? "আমার প্রোফাইল" : "My Profile", icon: UserCircle, show: true },
    { href: "/dashboard/approvals", label: t.approvals, icon: CheckSquare, show: isApprover },
    { href: "/dashboard/reports", label: t.reports, icon: BarChart3, show: isApprover },
    { href: "/dashboard/admin/scoring", label: t.scoringConfig, icon: Sliders, show: isAdmin },
    { href: "/dashboard/admin/members", label: t.members, icon: Users, show: isAdmin },
    { href: "/dashboard/admin/settings", label: t.settings, icon: Settings, show: isAdmin },
  ].filter((item) => item.show);

  const bottomNavItems = [
    { href: "/dashboard", label: locale === "bn" ? "স্কোর" : "Home", icon: LayoutDashboard, show: true },
    { href: "/dashboard/submit", label: locale === "bn" ? "জমা" : "Submit", icon: PlusCircle, show: true },
    { href: "/dashboard/approvals", label: locale === "bn" ? "অনুমোদন" : "Approve", icon: CheckSquare, show: isApprover },
    { href: "/dashboard/profile", label: locale === "bn" ? "প্রোফাইল" : "Profile", icon: UserCircle, show: true },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900 overflow-x-hidden max-w-full">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Futuristic Cyber-Emerald Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-slate-950 via-slate-900 to-emerald-950 text-slate-100 flex flex-col border-r border-emerald-500/15 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-emerald-500/15">
          <Link href="/dashboard" className="flex items-center gap-2.5 font-display font-bold text-lg tracking-tight">
            <BrandLogo className="w-9 h-9" />
            <span className="bg-gradient-to-r from-white via-emerald-200 to-cyan-300 bg-clip-text text-transparent">
              {t.appName}
            </span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            const bottomNavItems = [
    { href: "/dashboard", label: locale === "bn" ? "স্কোর" : "Home", icon: LayoutDashboard, show: true },
    { href: "/dashboard/submit", label: locale === "bn" ? "জমা" : "Submit", icon: PlusCircle, show: true },
    { href: "/dashboard/approvals", label: locale === "bn" ? "অনুমোদন" : "Approve", icon: CheckSquare, show: isApprover },
    { href: "/dashboard/profile", label: locale === "bn" ? "প্রোফাইল" : "Profile", icon: UserCircle, show: true },
  ].filter((item) => item.show);

  return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-emerald-500/90 to-teal-600/90 text-white shadow-lg shadow-emerald-900/40 border border-emerald-400/30"
                    : "text-slate-300 hover:bg-white/5 hover:text-emerald-200"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-emerald-500/15 bg-slate-950/40 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{user.name}</p>
            <p className="text-slate-400 truncate">{user.email}</p>
            <div className="flex flex-wrap gap-1 mt-2">
              {user.roles.map((r) => (
                <span
                  key={r}
                  className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 hover:text-rose-200 border border-white/10 text-slate-200 text-xs font-medium transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.signOut}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 sm:h-16 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 px-3 sm:px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <Link href="/dashboard" className="lg:hidden flex items-center gap-2">
              <BrandLogo className="w-8 h-8" />
              <span className="font-display font-bold text-sm text-slate-900">{t.appName}</span>
            </Link>
            <div className="hidden lg:flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-sm font-bold text-slate-800 tracking-tight">
                {t.appFullName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Language Switcher */}
            <button
              onClick={() => setLocale(locale === "en" ? "bn" : "en")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-700 transition shadow-sm"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              {locale === "en" ? "বাংলা" : "English"}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  if (!notifOpen && unreadCount > 0) markAllRead();
                }}
                className="relative p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-emerald-400 transition shadow-sm"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800">Notifications</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 mt-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="py-2 text-xs">
                          <p className="font-semibold text-slate-800">{n.title}</p>
                          <p className="text-slate-600 mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto overflow-x-hidden">
          {children}
        </main>

        {/* Android APK-style Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-slate-950/95 backdrop-blur-xl border-t border-emerald-500/20 px-2 py-1.5 flex items-center justify-around shadow-2xl">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl min-w-[60px] transition ${
                  active
                    ? "text-emerald-400"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition ${
                    active ? "bg-emerald-500/20 ring-1 ring-emerald-400/40" : ""
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold tracking-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl min-w-[60px] text-slate-400 hover:text-slate-200 transition"
          >
            <div className="p-1.5 rounded-xl">
              <Menu className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight">
              {locale === "bn" ? "মেনু" : "Menu"}
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
}
