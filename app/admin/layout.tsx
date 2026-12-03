"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCivicEye } from "@/lib/store";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import {
  BarChartIcon,
  BuildingIcon,
  CloseIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MapIcon,
  MenuIcon,
  SettingsIcon,
  ShieldIcon,
  UserIcon,
} from "@/components/shared/Icons";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboardIcon },
  { label: "Complaints", href: "/admin/complaints", icon: FileTextIcon },
  { label: "Unassigned Queue", href: "/admin/unassigned", icon: FileTextIcon },
  { label: "Staff Management", href: "/admin/staff", icon: UserIcon },
  { label: "Departments", href: "/admin/departments", icon: BuildingIcon },
  { label: "Authority Directory", href: "/admin/authorities", icon: ShieldIcon },
  { label: "Districts", href: "/admin/districts", icon: MapIcon },
  { label: "Citizens", href: "/admin/citizens", icon: UserIcon },
  { label: "Analytics", href: "/admin/analytics", icon: BarChartIcon },
  { label: "Notifications", href: "/admin/notifications", icon: FileTextIcon },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: ShieldIcon },
  { label: "Admin Profile", href: "/admin/profile", icon: UserIcon },
  { label: "Settings", href: "/admin/settings", icon: SettingsIcon },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logoutUser, addToast } = useCivicEye();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div style={{ padding: "40px" }}>
        <LoadingState rows={3} />
      </div>
    );
  }

  const isAdmin = user && (user.role === "administrator" || user.role === "super_admin");
  if (!isAdmin) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", backgroundColor: "var(--fog-light)" }}>
        <div style={{ maxWidth: "480px", width: "100%" }}>
          <EmptyState
            title="Administrator Access Required"
            description="You must sign in with an authorised administrator or super-administrator account to access the CivicEye Admin Portal."
            actionLabel="Go to Admin Login"
            actionHref="/admin/login"
            icon={<ShieldIcon size={24} />}
          />
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutUser();
    addToast("Signed out of Admin Portal.", "info");
    router.push("/admin/login");
  };

  return (
    <div className="dashboard-shell">
      {mobileOpen && (
        <div className="mobile-drawer-backdrop" style={{ zIndex: 35 }} onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`dashboard-sidebar ${mobileOpen ? "open" : ""}`} style={{ overflowY: "auto" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: "8px" }}>
            <Logo inverted href="/admin/dashboard" />
            <button type="button" onClick={() => setMobileOpen(false)} className="sidebar-mobile-toggle" style={{ color: "#ffffff" }}>
              <CloseIcon size={18} />
            </button>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "3px" }} aria-label="Admin navigation">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`sidebar-link ${active ? "active" : ""}`}
                  style={{ padding: "9px 14px", fontSize: "0.86rem" }}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.14)", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ paddingInline: "8px" }}>
            <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#ffffff" }}>{user.full_name}</div>
            <div style={{ fontSize: "0.74rem", color: "var(--lime-voltage)", textTransform: "uppercase", fontWeight: 700 }}>{user.role}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              padding: "9px 12px",
              borderRadius: "9999px",
              backgroundColor: "rgba(255,255,255,0.1)",
              color: "var(--lime-voltage)",
              fontSize: "0.8rem",
              fontWeight: 700,
            }}
          >
            <LogOutIcon size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              className="sidebar-mobile-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              style={{ width: "36px", height: "36px", borderRadius: "9999px", border: "1px solid var(--border-subtle)", alignItems: "center", justifyContent: "center" }}
            >
              <MenuIcon size={18} />
            </button>
            <div>
              <div style={{ fontWeight: 900, fontSize: "1.15rem", color: "var(--forest-ink)", textTransform: "uppercase" }}>
                CivicEye Punjab · Admin Portal
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--slate)" }}>
                Real-time PostgreSQL operations &amp; staff assignment control
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <Button href="/admin/unassigned" variant="secondary" size="sm">Unassigned Queue</Button>
            <Button href="/admin/staff" variant="primary" size="sm">+ Manage Staff</Button>
          </div>
        </header>

        <div className="dashboard-content">{children}</div>
      </div>
    </div>
  );
}
