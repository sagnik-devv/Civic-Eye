"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint } from "@/lib/store";
import { MetricCard } from "@/components/shared/MetricCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  ShieldIcon,
  SparklesIcon,
  UserIcon,
} from "@/components/shared/Icons";

interface AdminOverview {
  total_complaints: number;
  new_complaints: number;
  pending_verification: number;
  unassigned_complaints: number;
  assigned_complaints: number;
  in_progress_complaints: number;
  resolved_complaints: number;
  total_citizens: number;
  total_staff: number;
  active_authorities: number;
  average_resolution_hours: number | null;
}

interface OperationalSummary {
  executive_summary: string;
  top_hotspots: string[];
  urgent_risks: string[];
  department_bottlenecks: string[];
  recommended_actions: string[];
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [recentComplaints, setRecentComplaints] = useState<ApiComplaint[]>([]);
  const [unassigned, setUnassigned] = useState<ApiComplaint[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<OperationalSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const handleGenerateSummary = async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await apiRequest<{ summary: OperationalSummary }>("/ai/generate-summary", {
        method: "POST",
        body: JSON.stringify({ language: "en" }),
      });
      setAiSummary(res.data.summary);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : "AI Summary temporarily unavailable.");
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      apiRequest<{ overview: AdminOverview }>("/admin/dashboard/overview"),
      apiRequest<{ complaints: ApiComplaint[] }>("/admin/complaints?per_page=6"),
      apiRequest<{ complaints: ApiComplaint[] }>("/admin/complaints/unassigned?per_page=5"),
    ])
      .then(([ovRes, recRes, unRes]) => {
        setOverview(ovRes.data.overview);
        setRecentComplaints(recRes.data.complaints || []);
        setUnassigned(unRes.data.complaints || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;
  if (!overview) return <EmptyState title="Unable to load admin overview" description="Please refresh or try again shortly." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="grid-4">
        <MetricCard label="Total Complaints" value={overview.total_complaints} icon={<FileTextIcon size={18} />} />
        <MetricCard label="Unassigned Queue" value={overview.unassigned_complaints} positive={false} icon={<AlertTriangleIcon size={18} />} />
        <MetricCard label="Assigned / In Progress" value={overview.assigned_complaints + overview.in_progress_complaints} icon={<ClockIcon size={18} />} />
        <MetricCard label="Resolved" value={overview.resolved_complaints} icon={<CheckCircleIcon size={18} />} />
      </div>

      <div className="grid-4">
        <MetricCard label="Registered Citizens" value={overview.total_citizens} icon={<UserIcon size={18} />} />
        <MetricCard label="Active Staff" value={overview.total_staff} icon={<UserIcon size={18} />} />
        <MetricCard label="Verified Authorities" value={overview.active_authorities} icon={<ShieldIcon size={18} />} />
        <MetricCard
          label="Avg Resolution"
          value={Math.round(overview.average_resolution_hours || 0)}
          suffix=" hrs"
          icon={<ClockIcon size={18} />}
        />
      </div>

      <div className="card" style={{ borderLeft: "4px solid var(--forest-ink)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", display: "flex", alignItems: "center", gap: "8px" }}>
              <SparklesIcon size={18} />
              AI Daily Operational Summary
            </h2>
            <p className="text-muted" style={{ fontSize: "0.84rem", marginTop: "2px" }}>
              Generated from live Punjab complaint &amp; staff workload metrics.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={summaryLoading}
            onClick={handleGenerateSummary}
          >
            {summaryLoading ? "Generating Summary..." : aiSummary ? "Refresh AI Summary" : "Generate AI Summary"}
          </button>
        </div>

        {summaryError && (
          <p className="field-error" style={{ marginTop: "12px" }}>
            {summaryError}
          </p>
        )}

        {aiSummary && (
          <div style={{ marginTop: "16px", display: "grid", gap: "12px" }}>
            <p style={{ fontSize: "0.92rem", lineHeight: 1.55, color: "var(--forest-ink)" }}>
              {aiSummary.executive_summary}
            </p>
            <div className="grid-2" style={{ gap: "12px" }}>
              {aiSummary.urgent_risks.length > 0 && (
                <div className="card-fog">
                  <strong style={{ fontSize: "0.84rem" }}>Urgent Risks</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.82rem" }}>
                    {aiSummary.urgent_risks.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}
              {aiSummary.recommended_actions.length > 0 && (
                <div className="card-fog">
                  <strong style={{ fontSize: "0.84rem" }}>Recommended Actions</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.82rem" }}>
                    {aiSummary.recommended_actions.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)" }}>
              Unassigned Complaints ({overview.unassigned_complaints})
            </h2>
            <Link href="/admin/unassigned" className="text-link" style={{ fontSize: "0.85rem" }}>View all →</Link>
          </div>
          {unassigned.length === 0 ? (
            <p className="text-muted">No unassigned complaints awaiting action.</p>
          ) : (
            unassigned.map((c) => (
              <Link key={c.id} href={`/admin/complaints/${c.id}`} className="card-fog" style={{ padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: "0.82rem", color: "var(--forest-ink)" }}>{c.complaint_number}</div>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{c.title}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--slate)" }}>{c.district_name || "Punjab"} · {c.category}</div>
                </div>
                <PriorityBadge priority={c.priority} />
              </Link>
            ))
          )}
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)" }}>
              Recent Complaints
            </h2>
            <Link href="/admin/complaints" className="text-link" style={{ fontSize: "0.85rem" }}>Manage all →</Link>
          </div>
          {recentComplaints.length === 0 ? (
            <p className="text-muted">No complaints recorded yet.</p>
          ) : (
            recentComplaints.map((c) => (
              <Link key={c.id} href={`/admin/complaints/${c.id}`} className="card-fog" style={{ padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: "0.82rem", color: "var(--forest-ink)" }}>{c.complaint_number}</div>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{c.title}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--slate)" }}>
                    {c.assigned_staff_name ? `Officer: ${c.assigned_staff_name}` : "Unassigned"}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
