"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint } from "@/lib/store";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { SearchBar } from "@/components/shared/SearchBar";

export default function AdminComplaintsListPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ApiComplaint[]>([]);
  const [search, setSearch] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState("All");

  useEffect(() => {
    const params = new URLSearchParams({ per_page: "50" });
    if (assignmentFilter !== "All") params.set("assignment_status", assignmentFilter);
    if (search.trim()) params.set("search", search.trim());

    apiRequest<{ complaints: ApiComplaint[] }>(`/admin/complaints?${params.toString()}`)
      .then((res) => setItems(res.data.complaints || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [search, assignmentFilter]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="card" style={{ padding: "16px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search complaint #, title, or locality..." />
        <select
          className="select"
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value)}
          style={{ width: "auto", minWidth: "180px" }}
        >
          <option value="All">All Assignment States</option>
          <option value="UNASSIGNED">UNASSIGNED</option>
          <option value="ASSIGNED">ASSIGNED</option>
          <option value="ACCEPTED">ACCEPTED</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>
      </div>

      {loading ? (
        <LoadingState rows={3} />
      ) : items.length === 0 ? (
        <EmptyState title="No complaints found" description="No complaints match the current query in PostgreSQL." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Complaint #</th>
                <th>Issue</th>
                <th>District</th>
                <th>Assigned Officer</th>
                <th>Assignment</th>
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
                  <td>{c.assigned_staff_name || "Unassigned"}</td>
                  <td><span className="badge status-ai-analysed">{c.assignment_status}</span></td>
                  <td><PriorityBadge priority={c.priority} /></td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>
                    <Link href={`/admin/complaints/${c.id}`} className="btn btn-secondary btn-sm">
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
