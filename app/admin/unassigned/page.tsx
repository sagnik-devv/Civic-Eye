"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint } from "@/lib/store";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";

export default function AdminUnassignedPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApiComplaint[]>([]);

  useEffect(() => {
    apiRequest<{ complaints: ApiComplaint[] }>("/admin/complaints/unassigned?per_page=50")
      .then((res) => setItems(res.data.complaints || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;
  if (items.length === 0) {
    return (
      <EmptyState
        title="No unassigned complaints"
        description="All submitted complaints currently have an assigned staff member."
        actionLabel="View All Complaints"
        actionHref="/admin/complaints"
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
        Unassigned Complaints Queue ({items.length})
      </h1>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Complaint #</th>
              <th>Issue</th>
              <th>District</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.complaint_number}</td>
                <td>{c.title}</td>
                <td>{c.district_name || "Punjab"}</td>
                <td>{c.category}</td>
                <td><PriorityBadge priority={c.priority} /></td>
                <td><StatusBadge status={c.status} /></td>
                <td>
                  <Link href={`/admin/complaints/${c.id}`} className="btn btn-primary btn-sm">
                    Assign Staff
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
