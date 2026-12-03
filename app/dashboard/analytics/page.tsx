"use client";

import React, { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";
import { MetricCard } from "@/components/shared/MetricCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import {
  CategoryDistributionChart,
  ComplaintTrendsChart,
  DepartmentPerformanceChart,
  LocalityBarChart,
} from "@/components/charts/Charts";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
} from "@/components/shared/Icons";

export default function DashboardAnalyticsPage() {
  const { user } = useCivicEye();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState({
    total_complaints: 0,
    resolved_complaints: 0,
    high_priority_complaints: 0,
  });
  const [avgHours, setAvgHours] = useState<number>(0);
  const [trends, setTrends] = useState<{ day: string; reported: number; resolved: number }[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
  const [districtStats, setDistrictStats] = useState<{ locality: string; count: number; resolved: number }[]>([]);
  const [deptStats, setDeptStats] = useState<{ name: string; pending: number; resolved: number }[]>([]);

  useEffect(() => {
    if (!user) return;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [ovRes, rtRes, trRes, catRes, distRes, deptRes] = await Promise.all([
          apiRequest<{ overview: typeof overview }>("/dashboard/overview"),
          apiRequest<{ average_hours: number | null }>("/analytics/resolution-time"),
          apiRequest<{ trends: { period: string; reported: number; resolved: number }[] }>("/analytics/trends"),
          apiRequest<{ categories: { category: string; count: number }[] }>("/analytics/categories"),
          apiRequest<{ districts: { district_name: string; count: number }[] }>("/analytics/districts"),
          apiRequest<{ departments: { department_name: string; pending_complaints: number; resolved_complaints: number }[] }>("/analytics/departments"),
        ]);

        setOverview(ovRes.data.overview);
        setAvgHours(Math.round(rtRes.data.average_hours || 0));
        setTrends((trRes.data.trends || []).map((t) => ({ day: t.period, reported: t.reported, resolved: t.resolved })));
        setCategories(catRes.data.categories || []);
        setDistrictStats((distRes.data.districts || []).filter((d) => d.count > 0).map((d) => ({ locality: d.district_name, count: d.count, resolved: 0 })));
        setDeptStats((deptRes.data.departments || []).map((d) => ({ name: d.department_name, pending: d.pending_complaints, resolved: d.resolved_complaints })));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load analytics.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user]);

  if (!user) {
    return (
      <EmptyState
        title="Sign in required"
        description="Sign in as an authority or administrator to view PostgreSQL analytics."
        actionLabel="Sign In"
        actionHref="/login"
      />
    );
  }
  if (loading) return <LoadingState rows={3} />;
  if (error) return <EmptyState title="Analytics unavailable" description={error} />;

  const rate =
    overview.total_complaints > 0
      ? Math.round((overview.resolved_complaints / overview.total_complaints) * 100)
      : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="grid-4">
        <MetricCard label="Resolution Rate" value={rate} suffix="%" icon={<CheckCircleIcon size={18} />} />
        <MetricCard label="Avg Resolution Time" value={avgHours} suffix=" hrs" icon={<ClockIcon size={18} />} />
        <MetricCard label="High / Critical" value={overview.high_priority_complaints} positive={false} icon={<AlertTriangleIcon size={18} />} />
        <MetricCard label="Total Tracked" value={overview.total_complaints} icon={<FileTextIcon size={18} />} />
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Complaints Over Time
          </h2>
          {trends.length === 0 ? <p className="text-muted">No trend data yet.</p> : <ComplaintTrendsChart data={trends} />}
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Issues by Category
          </h2>
          {categories.length === 0 ? <p className="text-muted">No category data yet.</p> : <CategoryDistributionChart data={categories} />}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Issues by District
          </h2>
          {districtStats.length === 0 ? <p className="text-muted">No district complaints yet.</p> : <LocalityBarChart data={districtStats} />}
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Department Workload
          </h2>
          {deptStats.length === 0 ? <p className="text-muted">No departments configured yet.</p> : <DepartmentPerformanceChart data={deptStats} />}
        </div>
      </div>
    </div>
  );
}
