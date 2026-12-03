"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiAuthority, ApiComplaint, useCivicEye } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { RecommendedAuthorityCard } from "@/components/shared/RecommendedAuthorityCard";
import { ComplaintTimeline, TimelineRecord } from "@/components/citizen/ComplaintTimeline";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { MapPinIcon, ShieldIcon } from "@/components/shared/Icons";

const MapView = dynamic(
  () => import("@/components/maps/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: "280px" }} />,
  }
);

interface DetailPayload {
  complaint: ApiComplaint;
  images: { id: string; image_url: string | null; image_type: string; original_filename: string }[];
}

export default function CitizenComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, t } = useCivicEye();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailPayload | null>(null);
  const [timeline, setTimeline] = useState<TimelineRecord[]>([]);
  const [routing, setRouting] = useState<{
    authority_found: boolean;
    authority: ApiAuthority | null;
    reason: string;
  } | null>(null);
  const [assignment, setAssignment] = useState<{
    assignment_status: string;
    active_assignment: {
      staff_name: string | null;
      staff_designation: string | null;
      department_name: string | null;
      assigned_at: string;
    } | null;
  } | null>(null);

  useEffect(() => {
    if (!user) return;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [dRes, tRes, rRes, aRes] = await Promise.all([
          apiRequest<DetailPayload>(`/complaints/${params.id}`),
          apiRequest<{ timeline: TimelineRecord[] }>(`/complaints/${params.id}/timeline`),
          apiRequest<{ authority_found: boolean; authority: ApiAuthority | null; reason: string }>(
            `/complaints/${params.id}/authority`
          ),
          apiRequest<{
            assignment_status: string;
            active_assignment: {
              staff_name: string | null;
              staff_designation: string | null;
              department_name: string | null;
              assigned_at: string;
            } | null;
          }>(`/complaints/${params.id}/assignment`),
        ]);
        setDetail(dRes.data);
        setTimeline(tRes.data.timeline || []);
        setRouting(rRes.data);
        setAssignment(aRes.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load complaint details.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id, user]);

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <Link href="/my-reports" className="text-link">
            ← {t.nav.myReports}
          </Link>

          {!user ? (
            <EmptyState
              title="Sign in required"
              description="Sign in to view your complaint details."
              actionLabel={t.nav.signIn}
              actionHref="/login"
            />
          ) : loading ? (
            <LoadingState rows={3} />
          ) : error || !detail ? (
            <EmptyState
              title="Complaint unavailable"
              description={error || "The requested complaint could not be found."}
              actionLabel={t.nav.myReports}
              actionHref="/my-reports"
            />
          ) : (
            <>
              <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <span className="badge status-ai-analysed">{detail.complaint.complaint_number}</span>
                  <StatusBadge status={detail.complaint.status} />
                  <PriorityBadge priority={detail.complaint.priority} />
                </div>

                <h1 style={{ fontSize: "clamp(1.4rem, 2.8vw, 2rem)", fontWeight: 900, color: "var(--forest-ink)" }}>
                  {detail.complaint.title}
                </h1>

                <p style={{ color: "var(--charcoal)", fontSize: "1rem" }}>
                  {detail.complaint.original_description}
                </p>

                {detail.complaint.translated_description && (
                  <div className="card-fog" style={{ padding: "12px", fontSize: "0.9rem" }}>
                    <strong>AI Summary / Translation:</strong> {detail.complaint.translated_description}
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", paddingTop: "10px", borderTop: "1px solid var(--fog)", fontSize: "0.875rem", color: "var(--slate)" }}>
                  <span>
                    <strong style={{ color: "var(--forest-ink)" }}>District:</strong>{" "}
                    {detail.complaint.district_name || "Punjab"}
                  </span>
                  <span>
                    <strong style={{ color: "var(--forest-ink)" }}>Reported:</strong>{" "}
                    {formatDateTime(detail.complaint.created_at)}
                  </span>
                  {detail.complaint.complete_address && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      <MapPinIcon size={15} />
                      {detail.complaint.complete_address}
                    </span>
                  )}
                </div>
              </div>

              {assignment && (
                <div className="card" style={{ borderColor: "var(--forest-ink)", display: "grid", gap: "8px" }}>
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                    Assigned Officer &amp; Department
                  </h2>
                  {assignment.active_assignment && assignment.active_assignment.staff_name ? (
                    <div style={{ display: "grid", gap: "4px", fontSize: "0.92rem" }}>
                      <div><strong>Assigned To:</strong> {assignment.active_assignment.staff_name}</div>
                      <div><strong>Designation:</strong> {assignment.active_assignment.staff_designation || "Officer"}</div>
                      <div><strong>Department:</strong> {assignment.active_assignment.department_name || "Pending"}</div>
                      <div><strong>Assignment Status:</strong> {assignment.assignment_status}</div>
                      <div><strong>Assigned On:</strong> {formatDateTime(assignment.active_assignment.assigned_at)}</div>
                    </div>
                  ) : (
                    <p style={{ fontSize: "0.92rem", color: "var(--charcoal)" }}>
                      <strong>Awaiting Assignment:</strong> Your complaint has been received and is awaiting assignment to an eligible officer.
                    </p>
                  )}
                </div>
              )}

              {routing && routing.authority_found && routing.authority ? (
                <RecommendedAuthorityCard authority={routing.authority} reason={routing.reason} />
              ) : (
                routing && (
                  <div className="card-fog" style={{ padding: "16px", fontSize: "0.9rem" }}>
                    <strong>Authority Routing:</strong> {routing.reason}
                  </div>
                )
              )}

              {detail.images.length > 0 && (
                <div className="card">
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
                    Uploaded Evidence (S3 Signed URLs)
                  </h2>
                  <div className="grid-2">
                    {detail.images.map((img) =>
                      img.image_url ? (
                        <div key={img.id} style={{ borderRadius: "var(--radius-md)", overflow: "hidden", maxHeight: "260px" }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.image_url} alt={img.original_filename} style={{ width: "100%", height: "240px", objectFit: "cover" }} />
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              )}

              <div className="grid-2">
                {typeof detail.complaint.latitude === "number" &&
                  typeof detail.complaint.longitude === "number" && (
                    <div className="card">
                      <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
                        Punjab GPS Location
                      </h2>
                      <MapView
                        center={[detail.complaint.latitude, detail.complaint.longitude]}
                        zoom={14}
                        height="260px"
                        complaints={[detail.complaint]}
                      />
                    </div>
                  )}

                <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <ShieldIcon size={20} />
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                      Resolution Remarks
                    </h2>
                  </div>
                  <div className="card-fog">
                    <p style={{ fontSize: "0.9375rem", color: "var(--charcoal)" }}>
                      {detail.complaint.resolution_remarks || "No official resolution remarks recorded yet."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "18px" }}>
                  Status Timeline
                </h2>
                <ComplaintTimeline currentStatus={detail.complaint.status} timeline={timeline} />
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
