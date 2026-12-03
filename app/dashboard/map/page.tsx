"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { CATEGORY_META } from "@/lib/constants";
import { PUNJAB_CENTER } from "@/lib/data/punjab-districts";
import { ApiComplaint, useCivicEye } from "@/lib/store";
import { IssueCategory } from "@/lib/types";
import { SearchBar } from "@/components/shared/SearchBar";
import { FilterDropdown } from "@/components/shared/FilterDropdown";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { MapPinIcon } from "@/components/shared/Icons";

const MapView = dynamic(
  () => import("@/components/maps/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: "520px" }} />,
  }
);

const CATEGORIES = Object.keys(CATEGORY_META) as IssueCategory[];

export default function DashboardMapPage() {
  const { complaints, districts } = useCivicEye();

  const [localitySearch, setLocalitySearch] = useState("");
  const [district, setDistrict] = useState("All");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<ApiComplaint | null>(null);

  const districtNames = useMemo(() => districts.map((d) => d.district_name), [districts]);

  const filtered = useMemo(() => {
    const q = localitySearch.trim().toLowerCase();
    return complaints.filter((c) => {
      if (district !== "All" && c.district_name !== district) return false;
      if (category !== "All" && c.category !== category) return false;
      if (q) {
        const hay = `${c.district_name || ""} ${c.locality || ""} ${c.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, localitySearch, district, category]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="card" style={{ padding: "16px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
        <SearchBar value={localitySearch} onChange={setLocalitySearch} placeholder="Search Punjab locality..." />
        <FilterDropdown label="Districts" value={district} options={districtNames} onChange={setDistrict} />
        <FilterDropdown label="Categories" value={category} options={CATEGORIES} onChange={setCategory} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(280px, 1fr)", gap: "20px", alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <MapView center={PUNJAB_CENTER} zoom={8} height="520px" complaints={filtered} onMarkerClick={setSelected} />

          {selected && (
            <div className="card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px", borderColor: "var(--forest-ink)" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "560px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 800, color: "var(--forest-ink)" }}>{selected.complaint_number}</span>
                  <StatusBadge status={selected.status} />
                  <PriorityBadge priority={selected.priority} />
                </div>
                <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>{selected.title}</div>
                <div style={{ fontSize: "0.85rem", color: "var(--slate)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <MapPinIcon size={14} />
                  {selected.district_name || "Punjab"}
                </div>
              </div>
              <Button href={`/dashboard/complaints/${selected.id}`} variant="primary" size="sm">
                Manage Issue
              </Button>
            </div>
          )}
        </div>

        <div className="card" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px", maxHeight: "640px", overflowY: "auto" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
            Punjab Pins ({filtered.length})
          </h2>
          {filtered.length === 0 ? (
            <p className="text-muted">No geo-tagged complaints in database.</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                style={{
                  textAlign: "left",
                  padding: "12px",
                  borderRadius: "var(--radius-md)",
                  border: `1.5px solid ${selected?.id === item.id ? "var(--forest-ink)" : "var(--border-subtle)"}`,
                  backgroundColor: selected?.id === item.id ? "var(--linen-mist)" : "var(--paper)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "var(--forest-ink)" }}>{item.complaint_number}</span>
                  <PriorityBadge priority={item.priority} />
                </div>
                <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>{item.title}</div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--slate)" }}>
                  <span>{item.district_name || "Punjab"}</span>
                  <Link href={`/dashboard/complaints/${item.id}`} className="text-link">Open →</Link>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
