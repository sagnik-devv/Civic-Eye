"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCivicEye } from "@/lib/store";
import { Logo } from "@/components/shared/Logo";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import {
  CloseIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  SettingsIcon,
  ShieldIcon,
  UserIcon,
} from "@/components/shared/Icons";

const STAFF_NAV = [
  { label: "Dashboard", href: "/authority/dashboard", icon: LayoutDashboardIcon },
  { label: "Assigned Complaints", href: "/authority/complaints", icon: FileTextIcon },
  { label: "Notifications", href: "/authority/notifications", icon: FileTextIcon },
  { label: "My Profile", href: "/authority/profile", icon: UserIcon },
  { label: "Settings", href: "/authority/settings", icon: SettingsIcon },
];

export default function AuthorityLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logoutUser, addToast } = useCivicEye();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === "/authority/login") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div style={{ padding: "40px" }}>
        <LoadingState rows={3} />
      </div>
    );
  }

  if (!user || user.role !== "authority") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", backgroundColor: "var(--fog-light)" }}>
        <div style={{ maxWidth: "480px", width: "100%" }}>
          <EmptyState
            title="Staff Access Required"
            description="Sign in with a registered Punjab authority staff account to view assigned complaints."
            actionLabel="Go to Staff Login"
            actionHref="/authority/login"
            icon={<ShieldIcon size={24} />}
          />
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutUser();
    addToast("Signed out of Staff Portal.", "info");
    router.push("/authority/login");
  };

  return (
    <div className="dashboard-shell">
      {mobileOpen && (
        <div className="mobile-drawer-backdrop" style={{ zIndex: 35 }} onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`dashboard-sidebar ${mobileOpen ? "open" : ""}`}>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: "8px" }}>
            <Logo inverted href="/authority/dashboard" />
            <button type="button" onClick={() => setMobileOpen(false)} className="sidebar-mobile-toggle" style={{ color: "#ffffff" }}>
              <CloseIcon size={18} />
            </button>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "5px" }} aria-label="Staff navigation">
            {STAFF_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.href !== "/authority/dashboard" && pathname.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`sidebar-link ${active ? "active" : ""}`}>
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.14)", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ paddingInline: "8px" }}>
            <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#ffffff" }}>{user.full_name}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--lime-voltage)" }}>
              {user.designation || "Authority Officer"}
            </div>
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
              aria-label="Open staff menu"
              style={{ width: "36px", height: "36px", borderRadius: "9999px", border: "1px solid var(--border-subtle)", alignItems: "center", justifyContent: "center" }}
            >
              <MenuIcon size={18} />
            </button>
            <div>
              <div style={{ fontWeight: 900, fontSize: "1.15rem", color: "var(--forest-ink)", textTransform: "uppercase" }}>
                CivicEye Punjab · Officer Portal
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--slate)" }}>
                Assigned complaints &amp; field resolution workflow
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content">{children}</div>
      </div>
    </div>
  );
}
