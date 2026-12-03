"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { PUNJAB_CENTER, PUNJAB_DISTRICTS } from "@/lib/data/punjab-districts";
import { useCivicEye } from "@/lib/store";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { SearchBar } from "@/components/shared/SearchBar";
import { EmptyState } from "@/components/shared/EmptyState";
import { MapPinIcon } from "@/components/shared/Icons";

const MapView = dynamic(
  () => import("@/components/maps/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: "380px" }} />,
  }
);

export default function PunjabDistrictsPage() {
  const router = useRouter();
  const { districts, complaints, t } = useCivicEye();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return districts.filter((d) =>
      q ? d.district_name.toLowerCase().includes(q) : true
    );
  }, [districts, search]);

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <div style={{ maxWidth: "760px" }}>
            <span className="eyebrow">{t.districtsPage.eyebrow}</span>
            <h1 className="display-section" style={{ marginTop: "8px", fontSize: "clamp(2rem, 4vw, 3.1rem)" }}>
              {t.districtsPage.title}
            </h1>
            <p className="text-lead" style={{ marginTop: "10px" }}>
              {t.districtsPage.subtitle}
            </p>
          </div>

          <div className="card" style={{ padding: "16px" }}>
            <MapView
              center={PUNJAB_CENTER}
              zoom={8}
              height="380px"
              districts={PUNJAB_DISTRICTS}
              onDistrictClick={(d) => {
                const match = districts.find(
                  (dbDist) => dbDist.district_name.toLowerCase() === d.name.toLowerCase()
                );
                if (match) router.push(`/districts/${match.id}`);
              }}
            />
          </div>

          <div className="card" style={{ padding: "16px" }}>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search Punjab districts..."
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No Punjab districts loaded"
              description="Run `flask --app run.py import-punjab-districts` on the backend to populate the 23 official Punjab districts."
            />
          ) : (
            <div className="grid-3">
              {filtered.map((d) => {
                const distComplaints = complaints.filter((c) => c.district_id === d.id);
                const resolvedCount = distComplaints.filter(
                  (c) => c.status === "RESOLVED" || c.status === "CLOSED"
                ).length;

                return (
                  <div key={d.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="badge status-ai-analysed">{d.state}</span>
                      <span className="badge status-resolved">{d.verification_status}</span>
                    </div>
                    <h2 style={{ fontSize: "1.18rem", fontWeight: 900, color: "var(--forest-ink)" }}>
                      {d.district_name}
                    </h2>
                    <div className="card-fog" style={{ padding: "10px 12px", display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                      <span>Visible Reports: <strong>{distComplaints.length}</strong></span>
                      <span>Resolved: <strong style={{ color: "var(--spruce)" }}>{resolvedCount}</strong></span>
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--charcoal)", display: "flex", alignItems: "center", gap: "6px" }}>
                      <MapPinIcon size={14} />
                      Official State: Punjab, India
                    </div>
                    <div style={{ display: "flex", gap: "8px", marginTop: "auto", paddingTop: "6px" }}>
                      <Button href={`/districts/${d.id}`} variant="secondary" size="sm">
                        {t.districtsPage.openDashboard}
                      </Button>
                      <Button href={`/report?district=${encodeURIComponent(d.district_name)}`} variant="primary" size="sm">
                        Report
                      </Button>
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
