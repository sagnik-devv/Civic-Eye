"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useCivicEye } from "@/lib/store";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { SearchBar } from "@/components/shared/SearchBar";
import { FilterDropdown } from "@/components/shared/FilterDropdown";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { AlertTriangleIcon, CheckCircleIcon, SearchIcon, ShieldIcon } from "@/components/shared/Icons";

const DEFAULT_LEVELS = [
  "District Administration",
  "Urban Local Body",
  "Environmental Regulator",
  "Rural Administration",
  "State",
  "Specialised",
];

export default function AuthoritiesDirectoryPage() {
  const { authorities, districts, loading, backendError, t } = useCivicEye();
  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState("All");
  const [level, setLevel] = useState("All");

  const districtNames = useMemo(() => districts.map((d) => d.district_name), [districts]);
  const levelOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_LEVELS);
    authorities.forEach((a) => {
      if (a.authority_type) set.add(a.authority_type);
    });
    return Array.from(set).sort();
  }, [authorities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return authorities.filter((auth) => {
      if (level !== "All" && auth.authority_type !== level) return false;
      if (district !== "All" && auth.district_name !== district && auth.district_id !== null) {
        return false;
      }
      if (q) {
        const hay = `${auth.authority_name} ${auth.department_name || ""} ${auth.district_name || "Punjab"}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [authorities, search, district, level]);

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <div className="container">
          <div style={{ maxWidth: "780px", marginBottom: "32px" }}>
            <div className="eyebrow" style={{ marginBottom: "10px" }}>
              <ShieldIcon size={14} />
              {t.authoritiesPage.eyebrow}
            </div>
            <h1 className="display-section" style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)" }}>
              {t.authoritiesPage.title}
            </h1>
            <p className="text-lead" style={{ marginTop: "12px" }}>
              {t.authoritiesPage.subtitle}
            </p>
          </div>

          <div className="card" style={{ padding: "16px", marginBottom: "24px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
            <SearchBar value={search} onChange={setSearch} placeholder={t.authoritiesPage.searchPlaceholder} />
            <FilterDropdown label="Districts" value={district} options={districtNames} onChange={setDistrict} />
            <FilterDropdown label="Levels" value={level} options={levelOptions} onChange={setLevel} />
          </div>

          {loading ? (
            <LoadingState rows={3} />
          ) : backendError ? (
            <EmptyState
              title="Directory temporarily unavailable"
              description={backendError}
              icon={<AlertTriangleIcon size={22} />}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={authorities.length === 0 ? "No verified authorities listed yet" : t.common.noResults}
              description={
                authorities.length === 0
                  ? "The Punjab authority directory is empty until an administrator adds and verifies official records."
                  : "Adjust your search or filters to view matching authorities."
              }
              actionLabel={authorities.length === 0 ? "Admin Directory Management" : t.common.clearFilters}
              actionHref={authorities.length === 0 ? "/dashboard/directory-management" : undefined}
              onAction={
                authorities.length === 0
                  ? undefined
                  : () => {
                      setSearch("");
                      setDistrict("All");
                      setLevel("All");
                    }
              }
              icon={<SearchIcon size={22} />}
            />
          ) : (
            <div className="grid-2">
              {filtered.map((auth) => {
                const isVerified = auth.verification_status === "verified";
                return (
                  <div key={auth.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
                      <span className="badge status-assigned">{auth.authority_type}</span>
                      <span className={`badge ${isVerified ? "status-resolved" : "priority-medium"}`}>
                        {isVerified ? <CheckCircleIcon size={13} /> : <AlertTriangleIcon size={13} />}
                        {auth.verification_status}
                      </span>
                    </div>

                    <div>
                      <Link href={`/authorities/${auth.id}`} style={{ fontSize: "1.12rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                        {auth.authority_name}
                      </Link>
                      <p style={{ fontSize: "0.875rem", color: "var(--slate)", marginTop: "3px" }}>
                        {auth.department_name || "Department"} ·{" "}
                        {auth.district_name ? `${auth.district_name}, Punjab` : "Statewide (Punjab)"}
                      </p>
                    </div>

                    <div className="card-fog" style={{ padding: "12px", fontSize: "0.85rem", display: "grid", gap: "6px" }}>
                      <div>
                        <strong>{t.authorityRec.phone}:</strong>{" "}
                        {isVerified && auth.official_phone ? auth.official_phone : t.common.contactNotVerified}
                      </div>
                      <div>
                        <strong>{t.authorityRec.email}:</strong>{" "}
                        {isVerified && auth.official_email ? auth.official_email : t.common.contactNotVerified}
                      </div>
                      {auth.last_verified_at && (
                        <div style={{ fontSize: "0.78rem", color: "var(--slate)" }}>
                          Verified: {auth.last_verified_at.slice(0, 10)}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "auto" }}>
                      {isVerified && auth.official_phone && (
                        <a href={`tel:${auth.official_phone}`} className="btn btn-primary btn-sm">
                          {t.common.call} {auth.official_phone}
                        </a>
                      )}
                      {isVerified && auth.official_website && (
                        <a href={auth.official_website} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                          {t.common.openPortal} ↗
                        </a>
                      )}
                      <Link href={`/authorities/${auth.id}`} className="btn btn-ghost btn-sm" style={{ marginLeft: "auto" }}>
                        {t.authoritiesPage.viewProfile} →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
