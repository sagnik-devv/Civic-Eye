"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCivicEye } from "@/lib/store";
import {
  CameraIcon,
  FileTextIcon,
  MapPinIcon,
  ShieldIcon,
  UserIcon,
} from "./Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const HIDE_NAV_PREFIXES = ["/admin", "/authority", "/dashboard", "/login", "/register", "/staff"];

export function MobileAppShell() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { user, logoutUser, addToast } = useCivicEye();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const hideBottomNav = HIDE_NAV_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  const handleInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") {
      setInstallEvent(null);
    } else {
      setDismissedInstall(true);
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    setAccountSheetOpen(false);
    addToast("Signed out successfully.", "success");
    router.push("/");
  };

  const portalHref =
    user?.role === "super_admin" || user?.role === "administrator"
      ? "/admin/dashboard"
      : user?.role === "authority"
      ? "/authority/dashboard"
      : "/my-reports";

  const navItems = [
    { href: "/", label: "Home", icon: MapPinIcon },
    { href: "/report", label: "Report", icon: CameraIcon },
    { href: "/my-reports", label: "Reports", icon: FileTextIcon },
    { href: "/authorities", label: "Directory", icon: ShieldIcon },
  ];

  return (
    <>
      {installEvent && !dismissedInstall && (
        <div className="mobile-install-banner">
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.png"
              alt="CivicEye"
              style={{ width: 32, height: 32, borderRadius: 8, objectFit: "contain", background: "#fff", padding: 2 }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: "0.82rem", color: "#fff" }}>Install CivicEye Punjab</div>
              <div style={{ fontSize: "0.72rem", color: "#cfe5c4" }}>Use as a full-screen mobile app</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              onClick={handleInstall}
              style={{
                backgroundColor: "#9fe870",
                color: "#163300",
                border: "none",
                borderRadius: "999px",
                padding: "6px 12px",
                fontWeight: 800,
                fontSize: "0.76rem",
                cursor: "pointer",
              }}
            >
              Install
            </button>
            <button
              type="button"
              onClick={() => setDismissedInstall(true)}
              aria-label="Dismiss install prompt"
              style={{
                background: "transparent",
                border: "none",
                color: "#cfe5c4",
                fontSize: "1rem",
                cursor: "pointer",
                padding: "4px",
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {accountSheetOpen && user && (
        <div
          role="dialog"
          aria-label="Account Menu"
          onClick={() => setAccountSheetOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            backgroundColor: "rgba(14, 15, 12, 0.45)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "480px",
              backgroundColor: "#ffffff",
              borderTopLeftRadius: "22px",
              borderTopRightRadius: "22px",
              padding: "20px 18px calc(24px + env(safe-area-inset-bottom))",
              boxShadow: "0 -12px 32px rgba(0, 0, 0, 0.18)",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--fog)", paddingBottom: "10px" }}>
              <div>
                <div style={{ fontWeight: 800, color: "var(--forest-ink)", fontSize: "1rem" }}>{user.full_name}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--slate)" }}>{user.email} · {user.role.replace("_", " ")}</div>
              </div>
              <button
                type="button"
                onClick={() => setAccountSheetOpen(false)}
                aria-label="Close Account Menu"
                style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", padding: "6px" }}
              >
                ✕
              </button>
            </div>

            <Link
              href={portalHref}
              onClick={() => setAccountSheetOpen(false)}
              className="btn btn-secondary"
              style={{ width: "100%", justifyContent: "center" }}
            >
              {user.role === "citizen" ? "View My Reports" : "Open Portal Dashboard"}
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn-primary"
              style={{
                width: "100%",
                justifyContent: "center",
                backgroundColor: "#cb272f",
                borderColor: "#cb272f",
                color: "#ffffff",
              }}
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {!hideBottomNav && (
        <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`mobile-bottom-nav-item${active ? " active" : ""}`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {user ? (
            <button
              type="button"
              onClick={() => setAccountSheetOpen(true)}
              className={`mobile-bottom-nav-item${accountSheetOpen ? " active" : ""}`}
              style={{ background: accountSheetOpen ? "var(--linen-mist)" : "transparent", border: "none", cursor: "pointer" }}
            >
              <UserIcon size={19} />
              <span>Account</span>
            </button>
          ) : (
            <Link
              href="/login"
              className={`mobile-bottom-nav-item${pathname.startsWith("/login") ? " active" : ""}`}
            >
              <UserIcon size={19} />
              <span>Sign In</span>
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
