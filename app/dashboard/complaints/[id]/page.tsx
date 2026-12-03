"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiAuthority, ApiComplaint, useCivicEye } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/shared/Button";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { RecommendedAuthorityCard } from "@/components/shared/RecommendedAuthorityCard";
import { ComplaintTimeline, TimelineRecord } from "@/components/citizen/ComplaintTimeline";
import { CheckIcon, MapPinIcon } from "@/components/shared/Icons";

const MapView = dynamic(
  () => import("@/components/maps/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: "260px" }} />,
  }
);

export default function AuthorityComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const { authorities, departments, refreshComplaints, addToast } = useCivicEye();

  const [loading, setLoading] = useState(true);
  const [complaint, setComplaint] = useState<ApiComplaint | null>(null);
  const [timeline, setTimeline] = useState<TimelineRecord[]>([]);
  const [routing, setRouting] = useState<{
    authority_found: boolean;
    authority: ApiAuthority | null;
    reason: string;
  } | null>(null);

  const [authorityId, setAuthorityId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [priority, setPriority] = useState("medium");
  const [remarks, setRemarks] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadDetail = async () => {
    try {
      const [cRes, tRes, rRes] = await Promise.all([
        apiRequest<{ complaint: ApiComplaint }>(`/complaints/${params.id}`),
        apiRequest<{ timeline: TimelineRecord[] }>(`/complaints/${params.id}/timeline`),
        apiRequest<{ authority_found: boolean; authority: ApiAuthority | null; reason: string }>(
          `/complaints/${params.id}/authority`
        ),
      ]);
      const c = cRes.data.complaint;
      setComplaint(c);
      setTimeline(tRes.data.timeline || []);
      setRouting(rRes.data);
      setAuthorityId(c.assigned_authority_id || "");
      setDepartmentId(c.assigned_department_id || "");
      setPriority(c.priority || "medium");
      setRemarks(c.resolution_remarks || "");
    } catch {
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ complaint: ApiComplaint }>(`/complaints/${params.id}`),
      apiRequest<{ timeline: TimelineRecord[] }>(`/complaints/${params.id}/timeline`),
      apiRequest<{ authority_found: boolean; authority: ApiAuthority | null; reason: string }>(
        `/complaints/${params.id}/authority`
      ),
    ])
      .then(([cRes, tRes, rRes]) => {
        if (!active) return;
        const c = cRes.data.complaint;
        setComplaint(c);
        setTimeline(tRes.data.timeline || []);
        setRouting(rRes.data);
        setAuthorityId(c.assigned_authority_id || "");
        setDepartmentId(c.assigned_department_id || "");
        setPriority(c.priority || "medium");
        setRemarks(c.resolution_remarks || "");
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

  const handleTransition = async (newStatus: string) => {
    if (!complaint) return;
    setUpdating(true);
    try {
      await apiRequest(`/complaints/${complaint.id}/status`, {
        method: "POST",
        body: JSON.stringify({
          new_status: newStatus,
          remarks: remarks.trim() || undefined,
          authority_id: authorityId || undefined,
          department_id: departmentId || undefined,
          priority,
        }),
      });
      addToast(`Status updated to ${newStatus}.`, "success");
      await Promise.all([loadDetail(), refreshComplaints()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Status transition failed.", "error");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingState rows={3} />;
  if (!complaint) {
    return (
      <EmptyState
        title="Complaint not found"
        description="Unable to load this complaint. Please try again."
        actionLabel="Back to Complaints"
        actionHref="/dashboard/complaints"
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <Link href="/dashboard/complaints" className="text-link">
          ← Back to Complaint Queue
        </Link>
        <Button href={`/my-reports/${complaint.id}`} variant="secondary" size="sm">
          Citizen View
        </Button>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span className="badge status-ai-analysed">{complaint.complaint_number}</span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>

            <h2 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
              {complaint.title}
            </h2>
            <p style={{ color: "var(--charcoal)" }}>{complaint.original_description}</p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", paddingTop: "10px", borderTop: "1px solid var(--fog)", fontSize: "0.85rem", color: "var(--slate)" }}>
              <span><strong>Citizen:</strong> {complaint.citizen_name || "—"}</span>
              <span><strong>Submitted:</strong> {formatDateTime(complaint.created_at)}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <MapPinIcon size={14} />
                {complaint.district_name || "Punjab"}
              </span>
            </div>
          </div>

          {typeof complaint.latitude === "number" && typeof complaint.longitude === "number" && (
            <div className="card">
              <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
                Punjab Location ({complaint.district_name})
              </h3>
              <MapView center={[complaint.latitude, complaint.longitude]} zoom={14} height="250px" complaints={[complaint]} />
            </div>
          )}

          {routing && routing.authority_found && routing.authority && (
            <RecommendedAuthorityCard authority={routing.authority} reason={routing.reason} />
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 900, color: "var(--forest-ink)" }}>
              Authority Triage &amp; State Machine
            </h3>

            <div className="field-group">
              <label htmlFor="assign-auth" className="field-label">Assign Verified Authority</label>
              <select id="assign-auth" className="select" value={authorityId} onChange={(e) => setAuthorityId(e.target.value)}>
                <option value="">Select Authority</option>
                {authorities.map((a) => (
                  <option key={a.id} value={a.id}>{a.authority_name}</option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="assign-dept" className="field-label">Department</label>
              <select id="assign-dept" className="select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.department_name}</option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="assign-priority" className="field-label">Priority</label>
              <select id="assign-priority" className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="auth-remarks" className="field-label">Remarks (required for RESOLVED)</label>
              <textarea id="auth-remarks" rows={3} className="textarea" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <Button type="button" variant="secondary" size="sm" disabled={updating} onClick={() => handleTransition("VERIFIED")}>Verify</Button>
              <Button type="button" variant="secondary" size="sm" disabled={updating} onClick={() => handleTransition("ASSIGNED")}>Assign</Button>
              <Button type="button" variant="dark" size="sm" disabled={updating} onClick={() => handleTransition("IN_PROGRESS")}>In Progress</Button>
              <Button type="button" variant="primary" size="sm" disabled={updating} onClick={() => handleTransition("RESOLVED")}>
                <CheckIcon size={15} />
                Resolve
              </Button>
              <Button type="button" variant="danger" size="sm" disabled={updating} onClick={() => handleTransition("REJECTED")}>Reject</Button>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "16px" }}>
              Audit Timeline
            </h3>
            <ComplaintTimeline currentStatus={complaint.status} timeline={timeline} />
          </div>
        </div>
      </div>
    </div>
  );
}
