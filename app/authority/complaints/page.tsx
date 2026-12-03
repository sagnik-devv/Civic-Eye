"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint } from "@/lib/store";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";

export default function AuthorityComplaintsPage() {
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<ApiComplaint[]>([]);

  useEffect(() => {
    apiRequest<{ complaints: ApiComplaint[] }>("/authority/complaints?per_page=50")
      .then((res) => setComplaints(res.data.complaints || []))
      .catch(() => setComplaints([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;
  if (complaints.length === 0) {
    return <EmptyState title="No complaints assigned" description="You currently have no active assignments." />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
        Assigned Complaints ({complaints.length})
      </h1>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Complaint #</th>
              <th>Issue</th>
              <th>District</th>
              <th>Assignment</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {complaints.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.complaint_number}</td>
                <td>{c.title}</td>
                <td>{c.district_name || "Punjab"}</td>
                <td><span className="badge status-ai-analysed">{c.assignment_status}</span></td>
                <td><PriorityBadge priority={c.priority} /></td>
                <td><StatusBadge status={c.status} /></td>
                <td>
                  <Link href={`/authority/complaints/${c.id}`} className="btn btn-primary btn-sm">
                    Handle
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
