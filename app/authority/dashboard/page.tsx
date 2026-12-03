"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint } from "@/lib/store";
import { MetricCard } from "@/components/shared/MetricCard";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { CheckCircleIcon, ClockIcon, FileTextIcon } from "@/components/shared/Icons";

export default function AuthorityDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<ApiComplaint[]>([]);

  useEffect(() => {
    apiRequest<{ complaints: ApiComplaint[] }>("/authority/complaints?per_page=50")
      .then((res) => setComplaints(res.data.complaints || []))
      .catch(() => setComplaints([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;

  const newAssignments = complaints.filter((c) => c.assignment_status === "ASSIGNED").length;
  const accepted = complaints.filter((c) => c.assignment_status === "ACCEPTED").length;
  const inProgress = complaints.filter((c) => c.status === "IN_PROGRESS").length;
  const resolved = complaints.filter((c) => c.status === "RESOLVED" || c.status === "CLOSED").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="grid-4">
        <MetricCard label="Assigned to Me" value={complaints.length} icon={<FileTextIcon size={18} />} />
        <MetricCard label="New Assignments" value={newAssignments} icon={<ClockIcon size={18} />} />
        <MetricCard label="Accepted / Active" value={accepted + inProgress} icon={<ClockIcon size={18} />} />
        <MetricCard label="Resolved" value={resolved} icon={<CheckCircleIcon size={18} />} />
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
            My Assigned Complaints
          </h2>
          <Link href="/authority/complaints" className="text-link" style={{ fontSize: "0.85rem" }}>
            View all →
          </Link>
        </div>

        {complaints.length === 0 ? (
          <EmptyState title="No assigned complaints" description="Complaints assigned to you automatically or by an administrator will appear here." />
        ) : (
          complaints.slice(0, 8).map((c) => (
            <Link key={c.id} href={`/authority/complaints/${c.id}`} className="card-fog" style={{ padding: "14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: "0.82rem", color: "var(--forest-ink)" }}>{c.complaint_number}</div>
                <div style={{ fontWeight: 600 }}>{c.title}</div>
                <div style={{ fontSize: "0.78rem", color: "var(--slate)" }}>
                  {c.district_name || "Punjab"} · {c.category} · Assignment: {c.assignment_status}
                </div>
              </div>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
