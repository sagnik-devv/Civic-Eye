"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint } from "@/lib/store";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";

interface StaffDetail {
  id: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  employee_id: string | null;
  designation: string;
  department_name: string | null;
  district_name: string | null;
  jurisdiction: string | null;
  availability_status: string;
  active_workload: number;
  maximum_active_workload: number;
}

export default function AdminStaffDetailPage() {
  const params = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState<StaffDetail | null>(null);
  const [complaints, setComplaints] = useState<ApiComplaint[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<{ staff: StaffDetail }>(`/admin/staff/${params.id}`),
      apiRequest<{ complaints: ApiComplaint[] }>(`/admin/staff/${params.id}/complaints`),
    ])
      .then(([sRes, cRes]) => {
        setStaff(sRes.data.staff);
        setComplaints(cRes.data.complaints || []);
      })
      .catch(() => setStaff(null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <LoadingState rows={3} />;
  if (!staff) {
    return <EmptyState title="Staff member not found" description="Record not found." actionLabel="Back to Staff" actionHref="/admin/staff" />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <Link href="/admin/staff" className="text-link">← Back to Staff Management</Link>

      <div className="card" style={{ display: "grid", gap: "10px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "1.45rem", fontWeight: 900, color: "var(--forest-ink)" }}>{staff.full_name}</h1>
          <span className="badge status-resolved">{staff.availability_status}</span>
        </div>
        <div style={{ fontSize: "0.92rem", color: "var(--charcoal)" }}>
          <strong>Designation:</strong> {staff.designation} ·{" "}
          <strong>Employee ID:</strong> {staff.employee_id || "Not assigned"}
        </div>
        <div style={{ fontSize: "0.9rem", color: "var(--slate)" }}>
          <strong>Email:</strong> {staff.email} · <strong>District:</strong> {staff.district_name || "Statewide"} ·{" "}
          <strong>Department:</strong> {staff.department_name || "—"} ·{" "}
          <strong>Workload:</strong> {staff.active_workload} / {staff.maximum_active_workload}
        </div>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
          Assigned Complaints ({complaints.length})
        </h2>
        {complaints.length === 0 ? (
          <p className="text-muted">No complaints assigned to this officer yet.</p>
        ) : (
          complaints.map((c) => (
            <Link key={c.id} href={`/admin/complaints/${c.id}`} className="card-fog" style={{ padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: "0.82rem", color: "var(--forest-ink)" }}>{c.complaint_number}</div>
                <div style={{ fontWeight: 600 }}>{c.title}</div>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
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
