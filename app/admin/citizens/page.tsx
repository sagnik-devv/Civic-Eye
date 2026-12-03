"use client";

import React, { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { ApiUser } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";

export default function AdminCitizensPage() {
  const [loading, setLoading] = useState(true);
  const [citizens, setCitizens] = useState<ApiUser[]>([]);

  useEffect(() => {
    apiRequest<{ citizens: ApiUser[] }>("/admin/citizens?per_page=50")
      .then((res) => setCitizens(res.data.citizens || []))
      .catch(() => setCitizens([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;
  if (citizens.length === 0) {
    return <EmptyState title="No registered citizens yet" description="Citizens who register will appear here." />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
        Registered Citizens ({citizens.length})
      </h1>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>District</th>
              <th>Language</th>
              <th>Status</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {citizens.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.full_name}</td>
                <td>{c.email}</td>
                <td>{c.phone_number || "—"}</td>
                <td>{c.district_name || "—"}</td>
                <td>{c.preferred_language.toUpperCase()}</td>
                <td><span className="badge status-resolved">{c.account_status}</span></td>
                <td>{c.created_at ? formatDate(c.created_at) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
