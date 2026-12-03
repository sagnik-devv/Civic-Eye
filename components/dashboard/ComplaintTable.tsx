import Link from "next/link";
import { ApiComplaint } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";

interface ComplaintTableProps {
  complaints: ApiComplaint[];
  compact?: boolean;
}

export function ComplaintTable({
  complaints,
  compact = false,
}: ComplaintTableProps) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Complaint ID</th>
            <th>Issue</th>
            {!compact && <th>Citizen</th>}
            <th>District / Locality</th>
            <th>Category</th>
            <th>Priority</th>
            {!compact && <th>Department</th>}
            <th>Status</th>
            <th>Reported Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((c) => (
            <tr key={c.id}>
              <td style={{ fontWeight: 700, color: "var(--forest-ink)", whiteSpace: "nowrap" }}>
                {c.complaint_number}
              </td>
              <td style={{ maxWidth: "240px" }}>
                <div style={{ fontWeight: 600, color: "var(--obsidian)" }}>{c.title}</div>
              </td>
              {!compact && <td style={{ whiteSpace: "nowrap" }}>{c.citizen_name || "—"}</td>}
              <td style={{ whiteSpace: "nowrap", color: "var(--charcoal)" }}>
                {c.locality ? `${c.locality}, ` : ""}
                {c.district_name || "Punjab"}
              </td>
              <td style={{ whiteSpace: "nowrap" }}>{c.category}</td>
              <td>
                <PriorityBadge priority={c.priority} />
              </td>
              {!compact && (
                <td style={{ whiteSpace: "nowrap" }}>
                  {c.assigned_department_name || "Unassigned"}
                </td>
              )}
              <td>
                <StatusBadge status={c.status} />
              </td>
              <td style={{ whiteSpace: "nowrap", color: "var(--slate)" }}>
                {formatDate(c.created_at)}
              </td>
              <td>
                <Link
                  href={`/dashboard/complaints/${c.id}`}
                  className="btn btn-secondary btn-sm"
                >
                  Manage
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
