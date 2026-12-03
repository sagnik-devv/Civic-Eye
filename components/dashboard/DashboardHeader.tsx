"use client";

import { Button } from "@/components/shared/Button";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { MenuIcon } from "@/components/shared/Icons";

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  onMenuOpen?: () => void;
}

export function DashboardHeader({
  title,
  subtitle,
  onMenuOpen,
}: DashboardHeaderProps) {
  return (
    <header className="dashboard-topbar">
      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        {onMenuOpen && (
          <button
            type="button"
            className="sidebar-mobile-toggle"
            onClick={onMenuOpen}
            aria-label="Open dashboard menu"
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "9999px",
              border: "1px solid var(--border-subtle)",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--forest-ink)",
            }}
          >
            <MenuIcon size={18} />
          </button>
        )}
        <div>
          <h1
            style={{
              fontSize: "clamp(1.15rem, 2vw, 1.5rem)",
              fontWeight: 900,
              letterSpacing: "-0.02em",
              color: "var(--forest-ink)",
              textTransform: "uppercase",
              lineHeight: 1.1,
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <p style={{ fontSize: "0.875rem", color: "var(--slate)", marginTop: "3px" }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <LanguageToggle />
        <Button href="/dashboard/map" variant="secondary" size="sm">
          Punjab Map
        </Button>
        <Button href="/report" variant="primary" size="sm">
          + Report
        </Button>
      </div>
    </header>
  );
}
