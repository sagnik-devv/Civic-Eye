import { ComplaintStatus, IssueCategory, IssuePriority } from "./types";

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function getStatusClass(status: ComplaintStatus): string {
  switch (status) {
    case "Reported":
      return "status-reported";
    case "AI Analysed":
      return "status-ai-analysed";
    case "Verified":
      return "status-verified";
    case "Assigned":
      return "status-assigned";
    case "In Progress":
      return "status-in-progress";
    case "Resolved":
      return "status-resolved";
    case "Rejected":
      return "status-rejected";
  }
}

export function getPriorityClass(priority: IssuePriority): string {
  switch (priority) {
    case "Low":
      return "priority-low";
    case "Medium":
      return "priority-medium";
    case "High":
      return "priority-high";
    case "Critical":
      return "priority-critical";
  }
}

export function getCategoryColor(category: IssueCategory): string {
  switch (category) {
    case "Road Damage":
      return "#cb272f";
    case "Garbage Accumulation":
      return "#163300";
    case "Waterlogging":
      return "#0b4c72";
    case "Broken Streetlights":
      return "#b4690e";
    case "Open Drains":
      return "#054d28";
    case "Public Infrastructure":
      return "#454745";
  }
}

export function generateComplaintId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `CE-2026-${num}`;
}
