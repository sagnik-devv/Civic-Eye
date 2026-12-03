"use client";

import React, { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { ApiUser, useCivicEye } from "@/lib/store";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";

export default function DashboardSettingsPage() {
  const { user, addToast } = useCivicEye();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <EmptyState
        title="Sign in required"
        description="Sign in to manage your CivicEye Punjab profile settings."
        actionLabel="Sign In"
        actionHref="/login"
      />
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest<{ user: ApiUser }>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName.trim() || undefined,
          phone_number: phone.trim() || undefined,
        }),
      });
      addToast("Profile settings saved to PostgreSQL.", "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to save settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "740px" }}>
      <form onSubmit={handleSave} className="card" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)" }}>
          Account Profile
        </h2>

        <div className="grid-2" style={{ gap: "14px" }}>
          <div className="field-group">
            <label htmlFor="prof-name" className="field-label">Full Name</label>
            <input id="prof-name" type="text" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="field-group">
            <label htmlFor="prof-email" className="field-label">Email</label>
            <input id="prof-email" type="email" className="input" value={user.email} disabled />
          </div>
        </div>

        <div className="grid-2" style={{ gap: "14px" }}>
          <div className="field-group">
            <label htmlFor="prof-phone" className="field-label">Phone Number</label>
            <input id="prof-phone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="field-group">
            <label htmlFor="prof-role" className="field-label">Role</label>
            <input id="prof-role" type="text" className="input" value={user.role} disabled />
          </div>
        </div>

        <div>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>
    </div>
  );
}
