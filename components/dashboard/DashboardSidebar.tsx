"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCivicEye } from "@/lib/store";
import { Logo } from "@/components/shared/Logo";
import {
  BarChartIcon,
  BuildingIcon,
  CloseIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MapIcon,
  SettingsIcon,
  ShieldIcon,
} from "@/components/shared/Icons";

const SIDEBAR_LINKS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboardIcon },
  { label: "Complaints", href: "/dashboard/complaints", icon: FileTextIcon },
  { label: "Live Map", href: "/dashboard/map", icon: MapIcon },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChartIcon },
  { label: "Departments", href: "/dashboard/departments", icon: BuildingIcon },
  { label: "Directory Mgmt", href: "/dashboard/directory-management", icon: ShieldIcon },
  { label: "Settings", href: "/dashboard/settings", icon: SettingsIcon },
];

export function DashboardSidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logoutUser, addToast } = useCivicEye();

  const handleLogout = async () => {
    await logoutUser();
    addToast("Signed out of Authority Portal.", "info");
    router.push("/login");
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="mobile-drawer-backdrop"
          style={{ zIndex: 35 }}
          onClick={onClose}
        />
      )}
      <aside className={`dashboard-sidebar ${mobileOpen ? "open" : ""}`}>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: "8px" }}>
            <Logo inverted href="/dashboard" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="sidebar-mobile-toggle"
              style={{ color: "#ffffff", padding: "6px" }}
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "5px" }} aria-label="Dashboard navigation">
            {SIDEBAR_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`sidebar-link ${active ? "active" : ""}`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "18px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div style={{ paddingInline: "8px" }}>
            <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "#ffffff" }}>
              {user ? user.full_name : "Not Signed In"}
            </div>
            <div style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.68)", marginTop: "2px" }}>
              {user ? `${user.role.toUpperCase()} · Punjab` : "Sign in required"}
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <Link
              href="/"
              style={{
                flex: 1,
                textAlign: "center",
                padding: "9px 10px",
                borderRadius: "9999px",
                border: "1px solid rgba(255,255,255,0.22)",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "#ffffff",
              }}
            >
              Public Site
            </Link>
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
                fontSize: "0.78rem",
                fontWeight: 700,
              }}
            >
              <LogOutIcon size={15} />
              Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
