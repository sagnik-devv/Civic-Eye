"use client";

import React from "react";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";

export default function AdminNotificationsPage() {
  const { notifications, refreshNotifications } = useCivicEye();

  const markAll = async () => {
    await apiRequest("/notifications/read-all", { method: "POST" });
    await refreshNotifications();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
          Admin Notifications
        </h1>
        {notifications.length > 0 && (
          <Button type="button" variant="secondary" size="sm" onClick={markAll}>
            Mark All Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Real-time alerts for unassigned complaints and escalations appear here." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {notifications.map((n) => (
            <div key={n.id} className="card" style={{ borderColor: n.is_read ? "var(--border-subtle)" : "var(--forest-ink)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, color: "var(--forest-ink)" }}>
                <span>{n.title}</span>
                <span style={{ fontSize: "0.78rem", color: "var(--slate)" }}>{formatDateTime(n.created_at)}</span>
              </div>
              <p style={{ marginTop: "4px", fontSize: "0.9rem", color: "var(--charcoal)" }}>{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
