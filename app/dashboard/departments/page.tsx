"use client";

import React, { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { BuildingIcon } from "@/components/shared/Icons";

interface DeptStat {
  department_id: string;
  department_name: string;
  assigned_complaints: number;
  resolved_complaints: number;
  pending_complaints: number;
}

export default function DashboardDepartmentsPage() {
  const { user } = useCivicEye();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<DeptStat[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ departments: DeptStat[] }>("/analytics/departments")
      .then((res) => setItems(res.data.departments || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <EmptyState
        title="Sign in required"
        description="Sign in with an authority or administrator account to view department workloads."
        actionLabel="Sign In"
        actionHref="/login"
      />
    );
  }
  if (loading) return <LoadingState rows={2} />;
  if (items.length === 0) {
    return (
      <EmptyState
        title="No departments recorded in PostgreSQL"
        description="Departments added by administrators will appear here with real workload metrics."
      />
    );
  }

  return (
    <div className="grid-3">
      {items.map((dept) => {
        const rate =
          dept.assigned_complaints > 0
            ? Math.round((dept.resolved_complaints / dept.assigned_complaints) * 100)
            : 0;

        return (
          <div key={dept.department_id} className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
              <span
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "9999px",
                  backgroundColor: "var(--linen-mist)",
                  color: "var(--forest-ink)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <BuildingIcon size={19} />
              </span>
              <span className="badge status-resolved">{rate}% Resolved</span>
            </div>

            <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)" }}>
              {dept.department_name}
            </h2>

            <div className="card-fog" style={{ padding: "14px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", textAlign: "center" }}>
              <div>
                <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--forest-ink)" }}>{dept.assigned_complaints}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--slate)", fontWeight: 600 }}>Assigned</div>
              </div>
              <div>
                <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--alarm-red)" }}>{dept.pending_complaints}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--slate)", fontWeight: 600 }}>Pending</div>
              </div>
              <div>
                <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--spruce)" }}>{dept.resolved_complaints}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--slate)", fontWeight: 600 }}>Resolved</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
