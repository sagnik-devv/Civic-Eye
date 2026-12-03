"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiComplaint, useCivicEye } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/shared/Button";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { ComplaintTimeline, TimelineRecord } from "@/components/citizen/ComplaintTimeline";

export default function AuthorityStaffComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addToast } = useCivicEye();

  const [loading, setLoading] = useState(true);
  const [complaint, setComplaint] = useState<ApiComplaint | null>(null);
  const [timeline, setTimeline] = useState<TimelineRecord[]>([]);
  const [remarks, setRemarks] = useState("");
  const [commentText, setCommentText] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [resFile, setResFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchDetail = async () => {
    const res = await apiRequest<{
      complaint: ApiComplaint;
      timeline: TimelineRecord[];
    }>(`/authority/complaints/${params.id}`);
    setComplaint(res.data.complaint);
    setTimeline(res.data.timeline || []);
  };

  useEffect(() => {
    let active = true;
    apiRequest<{
      complaint: ApiComplaint;
      timeline: TimelineRecord[];
    }>(`/authority/complaints/${params.id}`)
      .then((res) => {
        if (!active) return;
        setComplaint(res.data.complaint);
        setTimeline(res.data.timeline || []);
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

  const handleAccept = async () => {
    setBusy(true);
    try {
      await apiRequest(`/authority/complaints/${params.id}/accept`, { method: "POST" });
      addToast("Assignment accepted.", "success");
      await fetchDetail();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to accept.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      addToast("Enter a reason to reject the assignment.", "error");
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/authority/complaints/${params.id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      addToast("Assignment rejected and returned to admin queue.", "info");
      router.push("/authority/complaints");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to reject.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (newStatus: string) => {
    setBusy(true);
    try {
      await apiRequest(`/authority/complaints/${params.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ new_status: newStatus, remarks: remarks.trim() || undefined }),
      });
      addToast(`Status updated to ${newStatus}.`, "success");
      await fetchDetail();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Status update failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setBusy(true);
    try {
      await apiRequest(`/authority/complaints/${params.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment: commentText.trim(), visibility: "public" }),
      });
      addToast("Comment posted.", "success");
      setCommentText("");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to post comment.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarks.trim()) {
      addToast("Resolution remarks are required.", "error");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("remarks", remarks.trim());
      if (resFile) form.append("file", resFile);

      await apiRequest(`/authority/complaints/${params.id}/resolution`, {
        method: "POST",
        body: form,
      });
      addToast("Complaint marked as RESOLVED.", "success");
      await fetchDetail();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Resolution failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState rows={3} />;
  if (!complaint) {
    return (
      <EmptyState
        title="Complaint unavailable"
        description="This complaint is not assigned to your account."
        actionLabel="Back to Assigned Complaints"
        actionHref="/authority/complaints"
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <Link href="/authority/complaints" className="text-link">← Back to Assigned Complaints</Link>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <span className="badge status-ai-analysed">{complaint.complaint_number}</span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>
            <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>{complaint.title}</h1>
            <p style={{ color: "var(--charcoal)" }}>{complaint.original_description}</p>
            <div style={{ fontSize: "0.85rem", color: "var(--slate)", borderTop: "1px solid var(--fog)", paddingTop: "10px" }}>
              <strong>District:</strong> {complaint.district_name || "Punjab"} ·{" "}
              <strong>Submitted:</strong> {formatDateTime(complaint.created_at)}
            </div>
          </div>

          {complaint.ai_analysis && (
            <div className="card" style={{ borderLeft: "4px solid var(--forest-ink)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                Gemini AI Assessment ({complaint.ai_analysis.confidence_score}% confidence)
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
              Status Timeline
            </h2>
            <ComplaintTimeline currentStatus={complaint.status} timeline={timeline} />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {complaint.assignment_status === "ASSIGNED" && (
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)" }}>Assignment Response</h2>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <Button type="button" variant="primary" size="sm" disabled={busy} onClick={handleAccept}>
                  Accept Assignment
                </Button>
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                <input className="input" placeholder="Rejection reason..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                <Button type="button" variant="danger" size="sm" disabled={busy} onClick={handleReject}>
                  Reject
                </Button>
              </div>
            </div>
          )}

          <form onSubmit={handleResolve} className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)" }}>Progress &amp; Resolution</h2>
            <textarea className="textarea" rows={3} placeholder="Progress update or final resolution remarks..." value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setResFile(e.target.files?.[0] || null)} />
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <Button type="button" variant="dark" size="sm" disabled={busy} onClick={() => handleStatus("IN_PROGRESS")}>
                Mark In Progress
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={busy}>
                Submit Resolution
              </Button>
            </div>
          </form>

          <form onSubmit={handleComment} className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)" }}>Citizen Update Comment</h2>
            <textarea className="textarea" rows={2} placeholder="Write a public update for the citizen..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
            <div>
              <Button type="submit" variant="secondary" size="sm" disabled={busy}>Post Comment</Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
