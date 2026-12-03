"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint, useCivicEye } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/shared/Button";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { ComplaintTimeline, TimelineRecord } from "@/components/citizen/ComplaintTimeline";

interface StaffOption {
  id: string;
  full_name: string;
  designation: string;
  district_name: string | null;
  department_name: string | null;
  availability_status: string;
  active_workload: number;
  maximum_active_workload: number;
}

interface AssignmentRecord {
  id: string;
  staff_name: string | null;
  staff_designation: string | null;
  authority_name: string | null;
  assignment_type: string;
  assignment_reason: string | null;
  assignment_status: string;
  assigned_at: string;
}

export default function AdminComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const { authorities, departments, addToast } = useCivicEye();

  const [loading, setLoading] = useState(true);
  const [complaint, setComplaint] = useState<ApiComplaint | null>(null);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [timeline, setTimeline] = useState<TimelineRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);

  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [selectedAuthorityId, setSelectedAuthorityId] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const reload = async () => {
    const [cRes, sRes] = await Promise.all([
      apiRequest<{
        complaint: ApiComplaint;
        assignments: AssignmentRecord[];
        timeline: TimelineRecord[];
      }>(`/admin/complaints/${params.id}`),
      apiRequest<{ staff: StaffOption[] }>("/admin/staff?per_page=100"),
    ]);
    const c = cRes.data.complaint;
    setComplaint(c);
    setAssignments(cRes.data.assignments || []);
    setTimeline(cRes.data.timeline || []);
    setStaffList(sRes.data.staff || []);
    setSelectedStaffId(c.assigned_staff_id || "");
    setSelectedAuthorityId(c.assigned_authority_id || "");
    setSelectedDepartmentId(c.assigned_department_id || "");
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{
        complaint: ApiComplaint;
        assignments: AssignmentRecord[];
        timeline: TimelineRecord[];
      }>(`/admin/complaints/${params.id}`),
      apiRequest<{ staff: StaffOption[] }>("/admin/staff?per_page=100"),
    ])
      .then(([cRes, sRes]) => {
        if (!active) return;
        const c = cRes.data.complaint;
        setComplaint(c);
        setAssignments(cRes.data.assignments || []);
        setTimeline(cRes.data.timeline || []);
        setStaffList(sRes.data.staff || []);
        setSelectedStaffId(c.assigned_staff_id || "");
        setSelectedAuthorityId(c.assigned_authority_id || "");
        setSelectedDepartmentId(c.assigned_department_id || "");
      })
      .catch(() => {
        if (active) setComplaint(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !selectedStaffId) {
      addToast("Please select a registered staff member.", "error");
      return;
    }
    setSaving(true);
    try {
      const endpoint = complaint.assigned_staff_id
        ? `/admin/complaints/${complaint.id}/reassign`
        : `/admin/complaints/${complaint.id}/assign`;

      await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({
          staff_id: selectedStaffId,
          authority_id: selectedAuthorityId || undefined,
          department_id: selectedDepartmentId || undefined,
          reason: reason.trim() || "Assigned by administrator.",
        }),
      });
      addToast("Complaint assignment saved.", "success");
      setReason("");
      await reload();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Assignment failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState rows={3} />;
  if (!complaint) {
    return (
      <EmptyState
        title="Complaint not found"
        description="Unable to load complaint details. Please try again."
        actionLabel="Back to Complaints"
        actionHref="/admin/complaints"
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <Link href="/admin/complaints" className="text-link">← Back to Admin Complaints</Link>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <span className="badge status-ai-analysed">{complaint.complaint_number}</span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              <span className="badge status-assigned">{complaint.assignment_status}</span>
            </div>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 900, color: "var(--forest-ink)" }}>
              {complaint.title}
            </h1>
            <p style={{ color: "var(--charcoal)" }}>{complaint.original_description}</p>
            <div style={{ fontSize: "0.85rem", color: "var(--slate)", borderTop: "1px solid var(--fog)", paddingTop: "10px" }}>
              <strong>Citizen:</strong> {complaint.citizen_name || "—"} ·{" "}
              <strong>District:</strong> {complaint.district_name || "Punjab"} ·{" "}
              <strong>Submitted:</strong> {formatDateTime(complaint.created_at)}
            </div>
          </div>

          {complaint.ai_analysis && (
            <div className="card" style={{ borderLeft: "4px solid var(--forest-ink)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                AI Issue Assessment ({complaint.ai_analysis.confidence_score}% confidence)
              </h2>
              <p style={{ fontSize: "0.88rem", color: "var(--charcoal)" }}>
                {complaint.ai_analysis.generated_description}
              </p>
              {complaint.ai_analysis.safety_concern && (
                <p style={{ fontSize: "0.84rem", color: "#991b1b" }}>
                  <strong>Safety Concern:</strong> {complaint.ai_analysis.safety_concern}
                </p>
              )}
              {complaint.ai_analysis.recommended_action && (
                <p style={{ fontSize: "0.84rem", color: "var(--spruce)", fontWeight: 600 }}>
                  <strong>Recommended Action:</strong> {complaint.ai_analysis.recommended_action}
                </p>
              )}
            </div>
          )}

          <div className="card">
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
              Assignment History ({assignments.length})
            </h2>
            {assignments.length === 0 ? (
              <p className="text-muted">No assignments recorded yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {assignments.map((a) => (
                  <div key={a.id} className="card-fog" style={{ padding: "12px", fontSize: "0.86rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                      <span>{a.staff_name || "Staff"} ({a.staff_designation || "Officer"})</span>
                      <span className="badge status-reported">{a.assignment_status} · {a.assignment_type}</span>
                    </div>
                    {a.assignment_reason && <p style={{ marginTop: "4px" }}>{a.assignment_reason}</p>}
                    <div style={{ fontSize: "0.75rem", color: "var(--slate)", marginTop: "4px" }}>
                      {formatDateTime(a.assigned_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
              Status Timeline
            </h2>
            <ComplaintTimeline currentStatus={complaint.status} timeline={timeline} />
          </div>
        </div>

        <form onSubmit={handleAssign} className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 900, color: "var(--forest-ink)" }}>
            {complaint.assigned_staff_id ? "Reassign Officer" : "Assign Responsible Staff"}
          </h2>

          <div className="field-group">
            <label htmlFor="adm-dept" className="field-label">Department</label>
            <select id="adm-dept" className="select" value={selectedDepartmentId} onChange={(e) => setSelectedDepartmentId(e.target.value)}>
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.department_name}</option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="adm-auth" className="field-label">Verified Authority</label>
            <select id="adm-auth" className="select" value={selectedAuthorityId} onChange={(e) => setSelectedAuthorityId(e.target.value)}>
              <option value="">Select Authority</option>
              {authorities.map((a) => (
                <option key={a.id} value={a.id}>{a.authority_name} ({a.verification_status})</option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="adm-staff" className="field-label">Eligible Registered Staff</label>
            <select id="adm-staff" className="select" value={selectedStaffId} onChange={(e) => setSelectedStaffId(e.target.value)}>
              <option value="">Select Staff Member</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} — {s.designation} ({s.district_name || "Punjab"} · Workload {s.active_workload}/{s.maximum_active_workload} · {s.availability_status})
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="adm-reason" className="field-label">Assignment / Reassignment Reason</label>
            <textarea id="adm-reason" rows={3} className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain routing or workload reason..." />
          </div>

          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving Assignment..." : complaint.assigned_staff_id ? "Confirm Reassignment" : "Confirm Assignment"}
          </Button>
        </form>
      </div>
    </div>
  );
}
