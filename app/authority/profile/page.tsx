"use client";

import React from "react";
import { useCivicEye } from "@/lib/store";
import { EmptyState } from "@/components/shared/EmptyState";

export default function AuthorityProfilePage() {
  const { user } = useCivicEye();
  if (!user) return <EmptyState title="Not signed in" description="Sign in to view your staff profile." />;

  return (
    <div className="card" style={{ maxWidth: "680px", display: "grid", gap: "12px" }}>
      <h1 style={{ fontSize: "1.45rem", fontWeight: 900, color: "var(--forest-ink)" }}>{user.full_name}</h1>
      <div><strong>Email:</strong> {user.email}</div>
      <div><strong>Role:</strong> {user.role}</div>
      <div><strong>Designation:</strong> {user.designation || "Not assigned"}</div>
      <div><strong>Employee ID:</strong> {user.employee_id || "Not assigned"}</div>
      <div><strong>District:</strong> {user.district_name || "Statewide (Punjab)"}</div>
      <div><strong>Account Status:</strong> {user.account_status}</div>
    </div>
  );
}
