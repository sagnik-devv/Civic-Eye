"use client";

import React from "react";
import { useCivicEye } from "@/lib/store";

export function Badge({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={`badge ${className}`} style={style}>
      {children}
    </span>
  );
}

const STATUS_CLASS_MAP: Record<string, string> = {
  DRAFT: "status-reported",
  SUBMITTED: "status-reported",
  Reported: "status-reported",
  AI_ANALYSED: "status-ai-analysed",
  "AI Analysed": "status-ai-analysed",
  UNDER_REVIEW: "status-verified",
  VERIFIED: "status-verified",
  Verified: "status-verified",
  ASSIGNED: "status-assigned",
  Assigned: "status-assigned",
  IN_PROGRESS: "status-in-progress",
  "In Progress": "status-in-progress",
  RESOLVED: "status-resolved",
  Resolved: "status-resolved",
  CLOSED: "status-resolved",
  REJECTED: "status-rejected",
  Rejected: "status-rejected",
  REOPENED: "status-verified",
};

const PRIORITY_CLASS_MAP: Record<string, string> = {
  low: "priority-low",
  Low: "priority-low",
  medium: "priority-medium",
  Medium: "priority-medium",
  high: "priority-high",
  High: "priority-high",
  critical: "priority-critical",
  Critical: "priority-critical",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useCivicEye();
  const label =
    (t.statuses as Record<string, string>)[status] ||
    status.replace(/_/g, " ");
  return (
    <span className={`badge ${STATUS_CLASS_MAP[status] || "status-reported"}`}>
      <span className="badge-dot" />
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const { t } = useCivicEye();
  const capitalized =
    priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
  const label =
    (t.priorities as Record<string, string>)[capitalized] || capitalized;
  return (
    <span className={`badge ${PRIORITY_CLASS_MAP[priority] || "priority-medium"}`}>
      {label}
    </span>
  );
}
