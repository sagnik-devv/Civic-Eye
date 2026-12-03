"use client";

import React, { useEffect, useState } from "react";
import { FileTextIcon, SparklesIcon } from "@/components/shared/Icons";
import { apiRequest } from "@/lib/api-client";
import { LoadingState } from "@/components/shared/LoadingState";
import { DepartmentPerformanceChart, LocalityBarChart } from "@/components/charts/Charts";

interface StaffPerf {
  staff_id: string;
  full_name: string;
  designation: string;
  district_name: string | null;
  availability_status: string;
  active_workload: number;
  resolved_complaints: number;
}

interface PeriodReport {
  title: string;
  executive_summary: string;
  key_findings: string[];
  district_highlights: string[];
  recommendations: string[];
}

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [staffPerf, setStaffPerf] = useState<StaffPerf[]>([]);
  const [districts, setDistricts] = useState<{ locality: string; count: number; resolved: number }[]>([]);
  const [departments, setDepartments] = useState<{ name: string; pending: number; resolved: number }[]>([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [report, setReport] = useState<PeriodReport | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const handleGenerateReport = async () => {
    setReportLoading(true);
    setReportError(null);
    try {
      const res = await apiRequest<{ report: PeriodReport }>("/ai/generate-report", {
        method: "POST",
        body: JSON.stringify({ language: "en" }),
      });
      setReport(res.data.report);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Failed to generate AI report.");
    } finally {
      setReportLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const text = [
      report.title,
      "",
      "EXECUTIVE SUMMARY",
      report.executive_summary,
      "",
      "KEY FINDINGS",
      ...report.key_findings.map((f) => `- ${f}`),
      "",
      "DISTRICT HIGHLIGHTS",
      ...report.district_highlights.map((d) => `- ${d}`),
      "",
      "RECOMMENDATIONS",
      ...report.recommendations.map((r) => `- ${r}`),
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "civiceye-punjab-ai-report.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    Promise.all([
      apiRequest<{ staff: StaffPerf[] }>("/admin/analytics/staff"),
      apiRequest<{ districts: { district_name: string; count: number }[] }>("/admin/analytics/districts"),
      apiRequest<{ departments: { department_name: string; pending_complaints: number; resolved_complaints: number }[] }>("/admin/analytics/departments"),
    ])
      .then(([sRes, distRes, deptRes]) => {
        setStaffPerf(sRes.data.staff || []);
        setDistricts((distRes.data.districts || []).filter((d) => d.count > 0).map((d) => ({ locality: d.district_name, count: d.count, resolved: 0 })));
        setDepartments((deptRes.data.departments || []).map((d) => ({ name: d.department_name, pending: d.pending_complaints, resolved: d.resolved_complaints })));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="card" style={{ borderLeft: "4px solid var(--forest-ink)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", display: "flex", alignItems: "center", gap: "8px" }}>
              <SparklesIcon size={18} />
              AI Administrative Period Report
            </h2>
            <p className="text-muted" style={{ fontSize: "0.84rem", marginTop: "2px" }}>
              Synthesizes real district, department, and SLA metrics from PostgreSQL into an exportable brief.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" disabled={reportLoading} onClick={handleGenerateReport}>
              {reportLoading ? "Generating..." : "Generate AI Report"}
            </button>
            {report && (
              <button type="button" className="btn btn-secondary" onClick={handleDownloadReport}>
                <FileTextIcon size={15} />
                Export Report
              </button>
            )}
          </div>
        </div>

        {reportError && <p className="field-error" style={{ marginTop: "10px" }}>{reportError}</p>}

        {report && (
          <div style={{ marginTop: "16px", display: "grid", gap: "12px" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--forest-ink)" }}>{report.title}</h3>
            <p style={{ fontSize: "0.9rem", lineHeight: 1.55 }}>{report.executive_summary}</p>
            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="card-fog">
                <strong style={{ fontSize: "0.84rem" }}>Key Findings</strong>
                <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.82rem" }}>
                  {report.key_findings.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
              <div className="card-fog">
                <strong style={{ fontSize: "0.84rem" }}>Recommendations</strong>
                <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.82rem" }}>
                  {report.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            District Distribution
          </h2>
          {districts.length === 0 ? <p className="text-muted">No district complaints yet.</p> : <LocalityBarChart data={districts} />}
        </div>
        <div className="card">
          <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
            Department Workload
          </h2>
          {departments.length === 0 ? <p className="text-muted">No departments configured yet.</p> : <DepartmentPerformanceChart data={departments} />}
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
          Staff Performance &amp; Active Workload
        </h2>
        {staffPerf.length === 0 ? (
          <p className="text-muted">No registered staff yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Officer</th>
                  <th>Designation</th>
                  <th>District</th>
                  <th>Availability</th>
                  <th>Active Workload</th>
                  <th>Resolved</th>
                </tr>
              </thead>
              <tbody>
                {staffPerf.map((s) => (
                  <tr key={s.staff_id}>
                    <td style={{ fontWeight: 700 }}>{s.full_name}</td>
                    <td>{s.designation}</td>
                    <td>{s.district_name || "Statewide"}</td>
                    <td>{s.availability_status}</td>
                    <td>{s.active_workload}</td>
                    <td>{s.resolved_complaints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
