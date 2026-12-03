"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CATEGORY_META } from "@/lib/constants";
import { useCivicEye } from "@/lib/store";
import { IssueCategory } from "@/lib/types";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { MetricCard } from "@/components/shared/MetricCard";
import { SearchBar } from "@/components/shared/SearchBar";
import { FilterDropdown } from "@/components/shared/FilterDropdown";
import { EmptyState } from "@/components/shared/EmptyState";
import { ComplaintCard } from "@/components/citizen/ComplaintCard";
import {
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  SearchIcon,
  SparklesIcon,
} from "@/components/shared/Icons";

const CATEGORIES = Object.keys(CATEGORY_META) as IssueCategory[];
const STATUSES = ["DRAFT", "SUBMITTED", "AI_ANALYSED", "UNDER_REVIEW", "VERIFIED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"];

function MyReportsContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "All";

  const { user, complaints, districts, t } = useCivicEye();
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState(
    CATEGORIES.includes(initialCat as IssueCategory) ? initialCat : "All"
  );
  const [statusFilter, setStatusFilter] = useState("All");

  const districtNames = useMemo(() => districts.map((d) => d.district_name), [districts]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === "RESOLVED" || c.status === "CLOSED").length;
    const inProgress = complaints.filter((c) => c.status === "IN_PROGRESS" || c.status === "ASSIGNED").length;
    const pending = Math.max(0, total - resolved - inProgress);
    return { total, pending, inProgress, resolved };
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (districtFilter !== "All" && c.district_name !== districtFilter) return false;
      if (categoryFilter !== "All" && c.category !== categoryFilter) return false;
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (q) {
        const hay = `${c.complaint_number} ${c.title} ${c.district_name || ""} ${c.locality || ""} ${c.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, search, districtFilter, categoryFilter, statusFilter]);

  if (!user) {
    return (
      <div className="container" style={{ maxWidth: "680px" }}>
        <EmptyState
          title="Sign in to view your Punjab complaints"
          description="Your submitted civic issues and status history are protected and stored per account."
          actionLabel={t.nav.signIn}
          actionHref="/login"
          icon={<FileTextIcon size={22} />}
        />
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "16px", marginBottom: "32px" }}>
        <div>
          <span className="eyebrow">Punjab Citizen Tracker</span>
          <h1 className="display-section" style={{ marginTop: "8px", fontSize: "clamp(2rem, 4vw, 3rem)" }}>
            {t.nav.myReports}
          </h1>
        </div>
        <Button href="/report" variant="primary">
          + {t.nav.reportIssue}
        </Button>
      </div>

      <div className="grid-4" style={{ marginBottom: "28px" }}>
        <MetricCard label={t.impact.totalReports} value={stats.total} icon={<FileTextIcon size={18} />} />
        <MetricCard label="Pending Review" value={stats.pending} icon={<ClockIcon size={18} />} />
        <MetricCard label="In Progress" value={stats.inProgress} icon={<SparklesIcon size={18} />} />
        <MetricCard label="Resolved" value={stats.resolved} icon={<CheckCircleIcon size={18} />} />
      </div>

      <div className="card" style={{ padding: "16px", marginBottom: "24px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
        <SearchBar value={search} onChange={setSearch} placeholder={t.common.searchPlaceholder} />
        <FilterDropdown label="Districts" value={districtFilter} options={districtNames} onChange={setDistrictFilter} />
        <FilterDropdown label="Categories" value={categoryFilter} options={CATEGORIES} onChange={setCategoryFilter} />
        <FilterDropdown label="Statuses" value={statusFilter} options={STATUSES} onChange={setStatusFilter} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t.common.noResults}
          description="No complaints found in PostgreSQL matching your current filters."
          actionLabel={complaints.length === 0 ? t.nav.reportIssue : t.common.clearFilters}
          actionHref={complaints.length === 0 ? "/report" : undefined}
          onAction={
            complaints.length === 0
              ? undefined
              : () => {
                  setSearch("");
                  setDistrictFilter("All");
                  setCategoryFilter("All");
                  setStatusFilter("All");
                }
          }
          icon={<SearchIcon size={22} />}
        />
      ) : (
        <div className="grid-3">
          {filtered.map((complaint) => (
            <ComplaintCard key={complaint.id} complaint={complaint} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyReportsPage() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <Suspense fallback={<div className="container">Loading...</div>}>
          <MyReportsContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
