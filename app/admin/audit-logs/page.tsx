"use client";

import React, { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";

interface AuditEntry {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  ip_address: string | null;
  created_at: string;
}

export default function AdminAuditLogsPage() {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AuditEntry[]>([]);

  useEffect(() => {
    apiRequest<{ audit_logs: AuditEntry[] }>("/admin/audit-logs?per_page=50")
      .then((res) => setLogs(res.data.audit_logs || []))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState rows={3} />;
  if (logs.length === 0) {
    return <EmptyState title="No audit logs recorded yet" description="Sensitive operations will be logged here." />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
        System Audit Logs
      </h1>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Entity ID</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td style={{ whiteSpace: "nowrap" }}>{formatDateTime(l.created_at)}</td>
                <td style={{ fontWeight: 700, color: "var(--forest-ink)" }}>{l.action}</td>
                <td>{l.entity_type}</td>
                <td style={{ fontSize: "0.8rem", color: "var(--slate)" }}>{l.entity_id}</td>
                <td>{l.ip_address || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
