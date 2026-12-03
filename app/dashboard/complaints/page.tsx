"use client";

import React, { useMemo, useState } from "react";
import { CATEGORY_META } from "@/lib/constants";
import { useCivicEye } from "@/lib/store";
import { IssueCategory } from "@/lib/types";
import { SearchBar } from "@/components/shared/SearchBar";
import { FilterDropdown } from "@/components/shared/FilterDropdown";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { ComplaintTable } from "@/components/dashboard/ComplaintTable";
import { SearchIcon } from "@/components/shared/Icons";

const CATEGORIES = Object.keys(CATEGORY_META) as IssueCategory[];
const PRIORITIES = ["low", "medium", "high", "critical"];
const STATUSES = ["DRAFT", "SUBMITTED", "AI_ANALYSED", "UNDER_REVIEW", "VERIFIED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"];
const PAGE_SIZE = 10;

export default function DashboardComplaintsPage() {
  const { complaints, districts, t } = useCivicEye();

  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState("All");
  const [category, setCategory] = useState("All");
  const [priority, setPriority] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);

  const districtNames = useMemo(() => districts.map((d) => d.district_name), [districts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (district !== "All" && c.district_name !== district) return false;
      if (category !== "All" && c.category !== category) return false;
      if (priority !== "All" && c.priority !== priority) return false;
      if (status !== "All" && c.status !== status) return false;
      if (q) {
        const hay = `${c.complaint_number} ${c.title} ${c.citizen_name || ""} ${c.district_name || ""} ${c.locality || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, search, district, category, priority, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="card" style={{ padding: "16px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t.common.searchPlaceholder} />
        <FilterDropdown label="Districts" value={district} options={districtNames} onChange={(v) => { setDistrict(v); setPage(1); }} />
        <FilterDropdown label="Categories" value={category} options={CATEGORIES} onChange={(v) => { setCategory(v); setPage(1); }} />
        <FilterDropdown label="Priorities" value={priority} options={PRIORITIES} onChange={(v) => { setPriority(v); setPage(1); }} />
        <FilterDropdown label="Statuses" value={status} options={STATUSES} onChange={(v) => { setStatus(v); setPage(1); }} />
      </div>

      {paginated.length === 0 ? (
        <EmptyState
          title={t.common.noResults}
          description="No complaints found in PostgreSQL matching your current filters."
          actionLabel={t.common.clearFilters}
          onAction={() => {
            setSearch("");
            setDistrict("All");
            setCategory("All");
            setPriority("All");
            setStatus("All");
          }}
          icon={<SearchIcon size={22} />}
        />
      ) : (
        <>
          <ComplaintTable complaints={paginated} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--slate)" }}>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              <Button type="button" variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <Button type="button" variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
