"use client";

import React, { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { ApiUser, useCivicEye } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/shared/Button";
import { LoadingState } from "@/components/shared/LoadingState";

export default function AdminProfilePage() {
  const { addToast } = useCivicEye();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ApiUser | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    apiRequest<{ profile: ApiUser }>("/admin/profile")
      .then((res) => {
        const p = res.data.profile;
        setProfile(p);
        setFullName(p.full_name || "");
        setPhone(p.phone_number || "");
        setDesignation((p as unknown as { designation?: string }).designation || "");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ profile: ApiUser }>("/admin/profile", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone_number: phone.trim() || null,
          designation: designation.trim() || null,
        }),
      });
      setProfile(res.data.profile);
      addToast("Administrator profile updated.", "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Update failed.", "error");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/admin/profile/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      addToast("Password changed successfully.", "success");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Password change failed.", "error");
    }
  };

  if (loading || !profile) return <LoadingState rows={2} />;

  return (
    <div style={{ maxWidth: "820px", display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="card" style={{ display: "grid", gap: "10px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "1.45rem", fontWeight: 900, color: "var(--forest-ink)" }}>{profile.full_name}</h1>
          <span className="badge status-resolved">{profile.role} · {profile.account_status}</span>
        </div>
        <div style={{ fontSize: "0.9rem", color: "var(--slate)" }}>
          <strong>Email:</strong> {profile.email} ·{" "}
          <strong>District Scope:</strong> {profile.district_name || "Punjab Statewide"} ·{" "}
          <strong>Created:</strong> {profile.created_at ? formatDateTime(profile.created_at) : "Unavailable"}
        </div>
      </div>

      <form onSubmit={handleProfileSave} className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>Update Profile</h2>
        <div className="grid-2" style={{ gap: "12px" }}>
          <div className="field-group">
            <label htmlFor="ap-name" className="field-label">Full Name</label>
            <input id="ap-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div className="field-group">
            <label htmlFor="ap-phone" className="field-label">Phone Number</label>
            <input id="ap-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>
        <div className="field-group">
          <label htmlFor="ap-desig" className="field-label">Official Designation</label>
          <input id="ap-desig" className="input" value={designation} onChange={(e) => setDesignation(e.target.value)} />
        </div>
        <div>
          <Button type="submit" variant="primary">Save Profile</Button>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>Security &amp; Password</h2>
        <div className="grid-2" style={{ gap: "12px" }}>
          <div className="field-group">
            <label htmlFor="ap-cur" className="field-label">Current Password</label>
            <input id="ap-cur" type="password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div className="field-group">
            <label htmlFor="ap-new" className="field-label">New Password (min 8 chars)</label>
            <input id="ap-new" type="password" className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
        </div>
        <div>
          <Button type="submit" variant="secondary">Change Password</Button>
        </div>
      </form>
    </div>
  );
}
