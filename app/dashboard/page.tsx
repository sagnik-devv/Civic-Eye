"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";
import { MetricCard } from "@/components/shared/MetricCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { ComplaintTable } from "@/components/dashboard/ComplaintTable";
import {
  CategoryDistributionChart,
  ComplaintTrendsChart,
} from "@/components/charts/Charts";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
} from "@/components/shared/Icons";

interface OverviewData {
  total_complaints: number;
  open_complaints: number;
  resolved_complaints: number;
  pending_verification: number;
  in_progress_complaints: number;
  high_priority_complaints: number;
}

export default function DashboardOverviewPage() {
  const { user, complaints } = useCivicEye();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [trends, setTrends] = useState<{ day: string; reported: number; resolved: number }[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);

  useEffect(() => {
    if (!user) return;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [ovRes, trRes, catRes] = await Promise.all([
          apiRequest<{ overview: OverviewData }>("/dashboard/overview"),
          apiRequest<{ trends: { period: string; reported: number; resolved: number }[] }>("/analytics/trends"),
          apiRequest<{ categories: { category: string; count: number }[] }>("/analytics/categories"),
        ]);
        setOverview(ovRes.data.overview);
        setTrends(
          (trRes.data.trends || []).map((r) => ({
            day: r.period,
            reported: r.reported,
            resolved: r.resolved,
          }))
        );
        setCategories(catRes.data.categories || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard metrics.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user]);

  if (!user) {
    return (
      <EmptyState
        title="Authority Sign-In Required"
        description="Sign in with an authorised authority or administrator account to access Punjab municipal operations."
        actionLabel="Sign In"
        actionHref="/login"
      />
    );
  }

  if (loading) return <LoadingState rows={3} />;

  if (error || !overview) {
    return (
      <EmptyState
        title="Dashboard Unavailable"
        description={error || "Your account does not have permission to view municipal analytics."}
        actionLabel="My Reports"
        actionHref="/my-reports"
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="grid-4">
        <MetricCard label="Total Complaints" value={overview.total_complaints} icon={<FileTextIcon size={18} />} />
        <MetricCard label="Pending Verification" value={overview.pending_verification} positive={false} icon={<ClockIcon size={18} />} />
        <MetricCard label="High Priority" value={overview.high_priority_complaints} positive={false} icon={<AlertTriangleIcon size={18} />} />
        <MetricCard label="Resolved Issues" value={overview.resolved_complaints} icon={<CheckCircleIcon size={18} />} />
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Complaint Trends (PostgreSQL)
          </h2>
          {trends.length === 0 ? (
            <p className="text-muted">No complaint trend data recorded yet.</p>
          ) : (
            <ComplaintTrendsChart data={trends} />
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Category Distribution (PostgreSQL)
          </h2>
          {categories.length === 0 ? (
            <p className="text-muted">No category data recorded yet.</p>
          ) : (
            <CategoryDistributionChart data={categories} />
          )}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
            Recent Incoming Reports
          </h2>
          <Link href="/dashboard/complaints" className="btn btn-secondary btn-sm">
            Open Full Queue
          </Link>
        </div>
        {complaints.length === 0 ? (
          <EmptyState
            title="No complaints in database"
            description="Submitted citizen complaints will appear here."
            actionLabel="Report Issue"
            actionHref="/report"
          />
        ) : (
          <ComplaintTable complaints={complaints.slice(0, 5)} compact />
        )}
      </div>
    </div>
  );
}
