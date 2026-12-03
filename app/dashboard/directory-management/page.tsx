"use client";

import React, { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { ApiAuthority, useCivicEye } from "@/lib/store";
import { Button } from "@/components/shared/Button";
import { Modal } from "@/components/shared/Modal";
import { EmptyState } from "@/components/shared/EmptyState";
import { CheckCircleIcon, AlertTriangleIcon } from "@/components/shared/Icons";

export default function DirectoryManagementPage() {
  const { authorities, districts, refreshPublicData, addToast, t } = useCivicEye();

  const [editing, setEditing] = useState<ApiAuthority | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [websiteInput, setWebsiteInput] = useState("");
  const [sourceInput, setSourceInput] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("Urban Local Body");
  const [newDistrictId, setNewDistrictId] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");

  const openEdit = (auth: ApiAuthority) => {
    setEditing(auth);
    setPhoneInput(auth.official_phone || "");
    setEmailInput(auth.official_email || "");
    setWebsiteInput(auth.official_website || "");
    setSourceInput(auth.source_url || "");
  };

  const handleSaveAndVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/authorities/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          official_phone: phoneInput.trim() || null,
          official_email: emailInput.trim() || null,
          official_website: websiteInput.trim() || null,
          source_url: sourceInput.trim() || null,
        }),
      });
      if (sourceInput.trim()) {
        await apiRequest(`/admin/authorities/${editing.id}/verify`, {
          method: "POST",
          body: JSON.stringify({ source_url: sourceInput.trim() }),
        });
      }
      addToast(`Updated ${editing.authority_name}.`, "success");
      setEditing(null);
      await refreshPublicData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to update authority.", "error");
    }
  };

  const handleAddAuthority = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await apiRequest("/authorities", {
        method: "POST",
        body: JSON.stringify({
          authority_name: newName.trim(),
          authority_type: newType,
          district_id: newDistrictId || null,
          source_url: newSourceUrl.trim() || null,
        }),
      });
      addToast("Authority record created (unverified until verified with source URL).", "success");
      setNewName("");
      setNewSourceUrl("");
      setAddOpen(false);
      await refreshPublicData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create authority.", "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <p style={{ color: "var(--slate)", fontSize: "0.92rem" }}>
          Administrator-only directory management backed by PostgreSQL &amp; audit logs.
        </p>
        <Button type="button" variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          + Add Authority Record
        </Button>
      </div>

      {authorities.length === 0 ? (
        <EmptyState
          title="Authority directory is empty"
          description="Add verified Punjab government authorities with official source URLs."
          actionLabel="+ Add Authority Record"
          onAction={() => setAddOpen(true)}
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Authority</th>
                <th>Level</th>
                <th>District</th>
                <th>Phone</th>
                <th>Verification</th>
                <th>Last Verified</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {authorities.map((auth) => {
                const isVerified = auth.verification_status === "verified";
                return (
                  <tr key={auth.id}>
                    <td style={{ fontWeight: 700, color: "var(--forest-ink)" }}>{auth.authority_name}</td>
                    <td>{auth.authority_type}</td>
                    <td>{auth.district_name || "Statewide (Punjab)"}</td>
                    <td>{auth.official_phone || t.common.contactNotVerified}</td>
                    <td>
                      <span className={`badge ${isVerified ? "status-resolved" : "priority-medium"}`}>
                        {isVerified ? <CheckCircleIcon size={12} /> : <AlertTriangleIcon size={12} />}
                        {auth.verification_status}
                      </span>
                    </td>
                    <td>{auth.last_verified_at ? auth.last_verified_at.slice(0, 10) : "Never"}</td>
                    <td>
                      <Button type="button" variant="secondary" size="sm" onClick={() => openEdit(auth)}>
                        Edit / Verify
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing ? `Verify: ${editing.authority_name}` : "Edit Authority"}>
        <form onSubmit={handleSaveAndVerify} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="field-group">
            <label htmlFor="edit-phone" className="field-label">Official Phone (leave blank if unverified)</label>
            <input id="edit-phone" type="text" className="input" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} />
          </div>
          <div className="field-group">
            <label htmlFor="edit-email" className="field-label">Official Email (leave blank if unverified)</label>
            <input id="edit-email" type="email" className="input" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
          </div>
          <div className="field-group">
            <label htmlFor="edit-web" className="field-label">Official Website URL</label>
            <input id="edit-web" type="url" className="input" value={websiteInput} onChange={(e) => setWebsiteInput(e.target.value)} />
          </div>
          <div className="field-group">
            <label htmlFor="edit-src" className="field-label">Verification Source URL (required to verify)</label>
            <input id="edit-src" type="url" className="input" value={sourceInput} onChange={(e) => setSourceInput(e.target.value)} />
          </div>
          <Button type="submit" variant="primary">Save &amp; Verify</Button>
        </form>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Punjab Authority Record">
        <form onSubmit={handleAddAuthority} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="field-group">
            <label htmlFor="new-auth-name" className="field-label">Official Authority Name</label>
            <input id="new-auth-name" type="text" className="input" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="new-auth-type" className="field-label">Authority Level</label>
              <select id="new-auth-type" className="select" value={newType} onChange={(e) => setNewType(e.target.value)}>
                <option value="State">State</option>
                <option value="District">District</option>
                <option value="Urban Local Body">Urban Local Body</option>
                <option value="Rural Administration">Rural Administration</option>
                <option value="Specialised">Specialised</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="new-auth-dist" className="field-label">District (Optional)</label>
              <select id="new-auth-dist" className="select" value={newDistrictId} onChange={(e) => setNewDistrictId(e.target.value)}>
                <option value="">Statewide (Punjab)</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.district_name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field-group">
            <label htmlFor="new-auth-src" className="field-label">Official Source URL</label>
            <input id="new-auth-src" type="url" className="input" value={newSourceUrl} onChange={(e) => setNewSourceUrl(e.target.value)} />
          </div>
          <Button type="submit" variant="primary">Create Authority Record</Button>
        </form>
      </Modal>
    </div>
  );
}
