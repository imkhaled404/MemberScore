"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  ClipboardPlus,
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
  ChevronRight,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { PwaInstallButton, PwaInstallBanner } from "@/components/PwaInstallPrompt";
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
    { href: "/dashboard/submit", label: t.submitActivity, icon: ClipboardPlus, show: true },
    { href: "/dashboard/profile", label: t.myProfile, icon: UserCircle, show: true },
    { href: "/dashboard/approvals", label: t.approvals, icon: CheckSquare, show: isApprover },
    { href: "/dashboard/reports", label: t.reports, icon: BarChart3, show: isApprover },
    { href: "/dashboard/admin/scoring", label: t.scoringConfig, icon: Sliders, show: isAdmin },
    { href: "/dashboard/admin/members", label: t.members, icon: Users, show: isAdmin },
    { href: "/dashboard/admin/settings", label: t.settings, icon: Settings, show: isAdmin },
  ].filter((item) => item.show);

  const bottomNavItems = [
    { href: "/dashboard", label: locale === "bn" ? "ড্যাশবোর্ড" : "Home", icon: LayoutDashboard, show: true },
    { href: "/dashboard/submit", label: locale === "bn" ? "রিপোর্ট" : "Submit", icon: ClipboardPlus, show: true },
    { href: "/dashboard/approvals", label: locale === "bn" ? "অনুমোদন" : "Approve", icon: CheckSquare, show: isApprover },
    { href: "/dashboard/reports", label: locale === "bn" ? "র‍্যাংকিং" : "Reports", icon: BarChart3, show: isApprover && !isAdmin },
    { href: "/dashboard/profile", label: locale === "bn" ? "প্রোফাইল" : "Profile", icon: UserCircle, show: true },
  ]
    .filter((item) => item.show)
    .slice(0, 4);

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-canvas text-ink overflow-x-hidden max-w-full">
      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Bangladesh Heritage Deep Green Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 lg:w-64 bg-gradient-to-b from-brand-800 via-brand-900 to-brand-950 text-white flex flex-col border-r border-brand-700/40 shadow-2xl lg:shadow-none transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="civic-stripe h-1 w-full shrink-0" />

        <div className="h-16 flex items-center justify-between px-5 border-b border-white/10">
          <Link
            href="/dashboard"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            <BrandLogo className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <p className="font-display font-extrabold text-base tracking-tight text-white truncate leading-none">
                {t.appName}
              </p>
              <p className="text-[10px] text-brand-200/80 font-medium truncate mt-1">
                {locale === "bn" ? "সবার আগে বাংলাদেশ" : "Sobar Age Bangladesh"}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-brand-200 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-white text-brand-800 shadow-sm font-semibold"
                    : "text-brand-100/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-crimson-600" : "text-brand-200/80 group-hover:text-gold-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {active && <ChevronRight className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-brand-950/50 space-y-3">
          <PwaInstallButton />

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-700 border border-gold-400/35 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-brand-200/75 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {user.roles.map((r) => (
              <span
                key={r}
                className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-gold-200 text-[10px] font-semibold tracking-wide"
              >
                {r}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-crimson-600 text-white text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.signOut}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Civic Stripe + Crisp Editorial Header */}
        <div className="sticky top-0 z-30">
          <div className="civic-stripe h-1 w-full" />
          <header className="h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-stone-200/90 px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link href="/dashboard" className="lg:hidden flex items-center gap-2 min-w-0">
                <BrandLogo className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <span className="block font-display font-extrabold text-sm text-brand-800 truncate leading-tight">
                    {t.appName}
                  </span>
                  <span className="block text-[10px] text-ink-subtle truncate">
                    {locale === "bn" ? "সবার আগে বাংলাদেশ" : "Member KPI Portal"}
                  </span>
                </div>
              </Link>
              <div className="hidden lg:block min-w-0">
                <p className="text-sm font-bold text-ink truncate leading-tight">
                  {t.appFullName}
                </p>
                <p className="text-[11px] text-ink-subtle truncate">{t.orgTagline}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:block">
                <PwaInstallButton compact />
              </div>

              {/* Quick Submit Shortcut on Desktop */}
              {pathname !== "/dashboard/submit" && (
                <Link
                  href="/dashboard/submit"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition"
                >
                  <ClipboardPlus className="w-3.5 h-3.5" />
                  {t.submitActivity}
                </Link>
              )}

              {/* Bilingual EN / বাংলা Switcher */}
              <button
                type="button"
                onClick={() => setLocale(locale === "en" ? "bn" : "en")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-canvas hover:border-brand-500 text-xs font-semibold text-ink transition"
              >
                <Globe className="w-3.5 h-3.5 text-brand-600" />
                <span>{locale === "en" ? "বাংলা" : "English"}</span>
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    if (!notifOpen && unreadCount > 0) markAllRead();
                  }}
                  className="relative p-2 rounded-xl border border-stone-200 bg-white text-ink-muted hover:text-brand-700 hover:border-brand-500 transition"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-crimson-600 text-white text-[10px] flex items-center justify-center font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-80 bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden z-50">
                    <div className="civic-stripe h-0.5" />
                    <div className="p-3.5">
                      <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
                        <span className="text-xs font-bold text-ink">
                          {locale === "bn" ? "নোটিফিকেশন" : "Notifications"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-medium text-ink-subtle hover:text-ink"
                        >
                          {locale === "bn" ? "বন্ধ করুন" : "Close"}
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-stone-100 mt-1">
                        {notifications.length === 0 ? (
                          <p className="text-xs text-ink-subtle py-6 text-center">
                            {locale === "bn" ? "কোনো নোটিফিকেশন নেই।" : "No notifications yet."}
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div key={n.id} className="py-2.5 text-xs">
                              <p className="font-semibold text-ink">{n.title}</p>
                              <p className="text-ink-muted mt-0.5 leading-relaxed">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>
        </div>

        <main className="flex-1 px-3 sm:px-5 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto overflow-x-hidden">
          <PwaInstallBanner />
          {children}
        </main>

        {/* Native-Style Mobile Bottom Navigation Dock */}
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-lg border-t border-stone-200 shadow-dock px-2 pt-1.5 pb-safe flex items-center justify-around"
        >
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
                className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl min-w-[60px] transition ${
                  active ? "text-brand-700" : "text-ink-subtle hover:text-ink"
                }`}
              >
                <div
                  className={`px-3 py-1 rounded-full transition ${
                    active ? "bg-brand-50 text-brand-700" : ""
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] tracking-tight ${active ? "font-bold" : "font-medium"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl min-w-[60px] text-ink-subtle hover:text-ink transition"
          >
            <div className="px-3 py-1 rounded-full">
              <Menu className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-medium tracking-tight">
              {locale === "bn" ? "মেনু" : "Menu"}
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
}
