"use client";

import Link from "next/link";
import { useCivicEye } from "@/lib/store";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useCivicEye();

  return (
    <footer
      style={{
        backgroundColor: "var(--obsidian)",
        color: "#ffffff",
        paddingBlock: "64px 36px",
        borderTop: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div className="container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "40px",
            marginBottom: "48px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <Logo inverted />
            <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.9rem", maxWidth: "280px" }}>
              {t.footer.desc}
            </p>
            <p
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: "var(--lime-voltage)",
              }}
            >
              {t.brand.tagline}
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--lime-voltage)", marginBottom: "14px" }}>
              {t.footer.citizenHeading}
            </h3>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.9rem", color: "rgba(255,255,255,0.8)" }}>
              <li><Link href="/report">{t.nav.reportIssue}</Link></li>
              <li><Link href="/my-reports">{t.nav.myReports}</Link></li>
              <li><Link href="/authorities">{t.nav.authorities}</Link></li>
              <li><Link href="/districts">{t.nav.districts}</Link></li>
              <li><Link href="/help">{t.nav.help}</Link></li>
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--lime-voltage)", marginBottom: "14px" }}>
              {t.footer.opsHeading}
            </h3>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.9rem", color: "rgba(255,255,255,0.8)" }}>
              <li><Link href="/dashboard">{t.nav.dashboard}</Link></li>
              <li><Link href="/dashboard/complaints">Punjab Complaints</Link></li>
              <li><Link href="/dashboard/map">Punjab Live Map</Link></li>
              <li><Link href="/dashboard/analytics">Analytics</Link></li>
              <li><Link href="/dashboard/directory-management">Directory Management</Link></li>
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--lime-voltage)", marginBottom: "14px" }}>
              {t.footer.contactHeading}
            </h3>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.9rem", color: "rgba(255,255,255,0.8)" }}>
              <li>Jurisdiction: Punjab, India (23 Districts)</li>
              <li>Emergency ERSS: 112 (24/7)</li>
              <li>PSPCL Electricity Fault: 1912</li>
              <li>
                <a
                  href="https://pgrs.punjab.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "var(--lime-voltage)", fontWeight: 600 }}
                >
                  Official Punjab PGRS ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "24px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            fontSize: "0.8125rem",
            color: "rgba(255,255,255,0.6)",
          }}
        >
          <span>{t.footer.copyright}</span>
          <span>Dedicated Civic Intelligence &amp; Municipal Governance Platform for Punjab, India.</span>
        </div>
      </div>
    </footer>
  );
}
