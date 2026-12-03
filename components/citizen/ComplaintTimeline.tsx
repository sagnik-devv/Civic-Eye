import { formatDateTime } from "@/lib/utils";
import { CheckIcon } from "@/components/shared/Icons";

export interface TimelineRecord {
  id: string;
  previous_status?: string | null;
  new_status: string;
  actor_name?: string | null;
  remarks?: string | null;
  created_at: string;
}

const ORDERED_STAGES = [
  "SUBMITTED",
  "AI_ANALYSED",
  "UNDER_REVIEW",
  "VERIFIED",
  "ASSIGNED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

export function ComplaintTimeline({
  currentStatus,
  timeline,
}: {
  currentStatus: string;
  timeline: TimelineRecord[];
}) {
  const isRejected = currentStatus === "REJECTED";
  const currentIndex = ORDERED_STAGES.indexOf(currentStatus);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
          gap: "8px",
        }}
      >
        {ORDERED_STAGES.map((stage, idx) => {
          const completed = !isRejected && currentIndex >= idx;
          const active = !isRejected && currentIndex === idx;
          return (
            <div
              key={stage}
              style={{
                padding: "10px 10px",
                borderRadius: "var(--radius-md)",
                border: `1.5px solid ${
                  active
                    ? "var(--forest-ink)"
                    : completed
                    ? "var(--lime-voltage)"
                    : "var(--border-subtle)"
                }`,
                backgroundColor: active
                  ? "var(--lime-voltage)"
                  : completed
                  ? "var(--linen-mist)"
                  : "var(--paper)",
                color: completed ? "var(--forest-ink)" : "var(--slate)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.72rem",
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              {completed && <CheckIcon size={13} />}
              <span>{stage.replace(/_/g, " ")}</span>
            </div>
          );
        })}
      </div>

      {isRejected && (
        <div
          className="badge status-rejected"
          style={{ alignSelf: "flex-start", padding: "8px 14px", fontSize: "0.85rem" }}
        >
          Complaint Rejected
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "6px" }}>
        {timeline.map((event) => (
          <div
            key={event.id}
            style={{
              display: "flex",
              gap: "14px",
              paddingLeft: "12px",
              borderLeft: "2px solid var(--lime-voltage)",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                <span style={{ fontWeight: 700, color: "var(--forest-ink)", fontSize: "0.92rem" }}>
                  {event.new_status.replace(/_/g, " ")}
                </span>
                <span style={{ fontSize: "0.78rem", color: "var(--slate)" }}>
                  {formatDateTime(event.created_at)}
                </span>
              </div>
              {event.remarks && (
                <p style={{ fontSize: "0.875rem", color: "var(--charcoal)", marginTop: "2px" }}>
                  {event.remarks}
                </p>
              )}
              {event.actor_name && (
                <span style={{ fontSize: "0.75rem", color: "var(--slate)" }}>
                  Updated by {event.actor_name}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
