"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCivicEye } from "@/lib/store";
import { Logo } from "./Logo";
import { Button } from "./Button";
import { LanguageToggle } from "./LanguageToggle";
import { CloseIcon, MenuIcon } from "./Icons";

export function Navbar() {
  const pathname = usePathname();
  const { user, t, unreadCount } = useCivicEye();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.authorities, href: "/authorities" },
    { label: t.nav.districts, href: "/districts" },
    { label: t.nav.myReports, href: "/my-reports" },
    { label: t.nav.help, href: "/help" },
  ];

  const isAdmin =
    user && (user.role === "administrator" || user.role === "super_admin");
  const isStaff = user && user.role === "authority";
  const portalHref = isAdmin
    ? "/admin/dashboard"
    : isStaff
    ? "/authority/dashboard"
    : "/my-reports";

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Logo />

          <nav className="nav-links" aria-label="Primary navigation">
            {navItems.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-pill ${isActive ? "active" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
            {(isAdmin || isStaff) && (
              <Link
                href={portalHref}
                className={`nav-pill ${pathname.startsWith("/admin") || pathname.startsWith("/authority") ? "active" : ""}`}
              >
                {t.nav.dashboard}
              </Link>
            )}
          </nav>

          <div className="nav-actions nav-actions-desktop">
            <LanguageToggle />
            {user ? (
              <Link
                href={portalHref}
                className="btn btn-ghost btn-sm"
                style={{ fontWeight: 600 }}
              >
                {user.full_name.split(" ")[0]}
                {unreadCount > 0 && (
                  <span
                    className="badge"
                    style={{
                      backgroundColor: "var(--lime-voltage)",
                      color: "var(--forest-ink)",
                      padding: "2px 7px",
                      fontSize: "0.7rem",
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </Link>
            ) : (
              <Button href="/login" variant="ghost" size="sm">
                {t.nav.signIn}
              </Button>
            )}
            <Button href="/report" variant="primary" size="sm">
              {t.nav.reportIssue}
            </Button>
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon size={20} />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="mobile-drawer" role="dialog" aria-label="Mobile navigation">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Logo />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9999px",
                  border: "1px solid var(--border-subtle)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div>
              <LanguageToggle />
            </div>

            <nav style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {navItems.map((item) => {
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`nav-pill ${isActive ? "active" : ""}`}
                    style={{ display: "block" }}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {(isAdmin || isStaff) && (
                <Link
                  href={portalHref}
                  onClick={() => setDrawerOpen(false)}
                  className={`nav-pill ${pathname.startsWith("/admin") || pathname.startsWith("/authority") ? "active" : ""}`}
                  style={{ display: "block" }}
                >
                  {t.nav.dashboard}
                </Link>
              )}
            </nav>

            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "10px" }}>
              <Button href="/login" variant="secondary" onClick={() => setDrawerOpen(false)}>
                {user ? user.full_name : t.nav.signIn}
              </Button>
              <Button href="/report" variant="primary" onClick={() => setDrawerOpen(false)}>
                {t.nav.reportIssue}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
