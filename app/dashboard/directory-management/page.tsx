"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { ApiAuthority, useCivicEye } from "@/lib/store";
import { Button } from "@/components/shared/Button";
import { Modal } from "@/components/shared/Modal";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { CheckCircleIcon, AlertTriangleIcon } from "@/components/shared/Icons";

const AUTHORITY_TYPES = [
  "District Administration",
  "Urban Local Body",
  "Environmental Regulator",
  "Rural Administration",
  "State",
  "Specialised",
];

function MissingValue({ label = "Not available in directory" }: { label?: string }) {
  return <span style={{ color: "var(--slate)", fontStyle: "italic", fontSize: "0.84rem" }}>{label}</span>;
}

export default function DirectoryManagementPage() {
  const { districts, departments, refreshPublicData, addToast } = useCivicEye();

  const [rows, setRows] = useState<ApiAuthority[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncingCsv, setSyncingCsv] = useState(false);
  const [verifyingAll, setVerifyingAll] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("");
  const [showInactive, setShowInactive] = useState(false);

  // Modals
  const [viewing, setViewing] = useState<ApiAuthority | null>(null);
  const [editing, setEditing] = useState<ApiAuthority | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Edit form state
  const [phoneInput, setPhoneInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [designationInput, setDesignationInput] = useState("");
  const [websiteInput, setWebsiteInput] = useState("");
  const [portalInput, setPortalInput] = useState("");
  const [sourceInput, setSourceInput] = useState("");
  const [statusInput, setStatusInput] = useState<"verified" | "unverified" | "rejected">("unverified");

  // Add form state
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("Urban Local Body");
  const [newDistrictId, setNewDistrictId] = useState("");
  const [newDepartmentId, setNewDepartmentId] = useState("");
  const [newDesignation, setNewDesignation] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPortalUrl, setNewPortalUrl] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");

  const fetchAuthorities = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest<{ authorities: ApiAuthority[] }>(
        `/authorities?per_page=250&include_inactive=${showInactive ? "true" : "false"}`
      );
      setRows(res.data.authorities || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load authority directory.");
    } finally {
      setLoading(false);
    }
  }, [showInactive]);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ authorities: ApiAuthority[] }>(
      `/authorities?per_page=250&include_inactive=${showInactive ? "true" : "false"}`
    )
      .then((res) => {
        if (cancelled) return;
        setRows(res.data.authorities || []);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Failed to load authority directory.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showInactive]);

  const distinctTypes = useMemo(() => {
    const set = new Set<string>(AUTHORITY_TYPES);
    rows.forEach((r) => {
      if (r.authority_type) set.add(r.authority_type);
    });
    return Array.from(set).sort();
  }, [rows]);

  const distinctDepartments = useMemo(() => {
    const map = new Map<string, string>();
    departments.forEach((d) => map.set(d.id, d.department_name));
    rows.forEach((r) => {
      if (r.department_id && r.department_name) map.set(r.department_id, r.department_name);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [departments, rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((a) => {
      if (districtFilter && (a.district_id || "STATEWIDE") !== districtFilter) return false;
      if (typeFilter && a.authority_type !== typeFilter) return false;
      if (departmentFilter && a.department_id !== departmentFilter) return false;
      if (verificationFilter && a.verification_status !== verificationFilter) return false;
      if (!q) return true;
      return (
        a.authority_name.toLowerCase().includes(q) ||
        (a.district_name || "").toLowerCase().includes(q) ||
        (a.department_name || "").toLowerCase().includes(q) ||
        (a.officer_designation || "").toLowerCase().includes(q) ||
        (a.official_email || "").toLowerCase().includes(q) ||
        (a.handled_categories || []).join(" ").toLowerCase().includes(q)
      );
    });
  }, [rows, search, districtFilter, typeFilter, departmentFilter, verificationFilter]);

  // District-wise grouping
  const groupedByDistrict = useMemo(() => {
    const groups = new Map<string, ApiAuthority[]>();
    filtered.forEach((item) => {
      const key = item.district_name || "Statewide (Punjab)";
      const list = groups.get(key) || [];
      list.push(item);
      groups.set(key, list);
    });
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const openEdit = (auth: ApiAuthority) => {
    setEditing(auth);
    setPhoneInput(auth.official_phone || "");
    setMobileInput(auth.official_mobile || "");
    setEmailInput(auth.official_email || "");
    setDesignationInput(auth.officer_designation || "");
    setWebsiteInput(auth.official_website || "");
    setPortalInput(auth.official_complaint_portal || "");
    setSourceInput(auth.source_url || "");
    setStatusInput(
      auth.verification_status === "verified" || auth.verification_status === "rejected"
        ? auth.verification_status
        : "unverified"
    );
  };

  const handleSaveAuthority = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/authorities/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          official_phone: phoneInput.trim() || null,
          official_mobile: mobileInput.trim() || null,
          official_email: emailInput.trim() || null,
          officer_designation: designationInput.trim() || null,
          official_website: websiteInput.trim() || null,
          official_complaint_portal: portalInput.trim() || null,
          source_url: sourceInput.trim() || null,
          verification_status: statusInput,
        }),
      });
      if (statusInput === "verified" && sourceInput.trim()) {
        await apiRequest(`/admin/authorities/${editing.id}/verify`, {
          method: "POST",
          body: JSON.stringify({ source_url: sourceInput.trim() }),
        });
      }
      addToast(`Updated ${editing.authority_name}.`, "success");
      setEditing(null);
      await Promise.all([fetchAuthorities(), refreshPublicData()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to update authority.", "error");
    }
  };

  const handleToggleActive = async (auth: ApiAuthority) => {
    const active = auth.is_active !== false;
    const endpoint = active ? `/authorities/${auth.id}/deactivate` : `/authorities/${auth.id}/reactivate`;
    try {
      await apiRequest(endpoint, { method: "POST" });
      addToast(
        `${auth.authority_name} ${active ? "deactivated" : "reactivated"}.`,
        "success"
      );
      await Promise.all([fetchAuthorities(), refreshPublicData()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to change authority status.", "error");
    }
  };

  const handleImportCsv = async () => {
    setSyncingCsv(true);
    try {
      const res = await apiRequest<{
        created: number;
        skipped_existing: number;
        total_rows: number;
      }>("/admin/authorities/import-csv", { method: "POST" });
      addToast(
        `Directory synced: ${res.data.created} added, ${res.data.skipped_existing} existing preserved.`,
        "success"
      );
      await Promise.all([fetchAuthorities(), refreshPublicData()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Directory sync failed.", "error");
    } finally {
      setSyncingCsv(false);
    }
  };

  const handleVerifyAll = async () => {
    setVerifyingAll(true);
    try {
      const res = await apiRequest<{ verified_count: number }>("/admin/authorities/verify-all", {
        method: "POST",
      });
      addToast(`Verified ${res.data.verified_count} authority records.`, "success");
      await Promise.all([fetchAuthorities(), refreshPublicData()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Bulk verification failed.", "error");
    } finally {
      setVerifyingAll(false);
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
          department_id: newDepartmentId || null,
          officer_designation: newDesignation.trim() || null,
          official_email: newEmail.trim() || null,
          official_phone: newPhone.trim() || null,
          official_complaint_portal: newPortalUrl.trim() || null,
          source_url: newSourceUrl.trim() || null,
        }),
      });
      addToast("Authority record created (unverified until verified with source URL).", "success");
      setNewName("");
      setNewDesignation("");
      setNewEmail("");
      setNewPhone("");
      setNewPortalUrl("");
      setNewSourceUrl("");
      setAddOpen(false);
      await Promise.all([fetchAuthorities(), refreshPublicData()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create authority.", "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <p style={{ color: "var(--slate)", fontSize: "0.92rem" }}>
            District-wise Punjab authority directory ({rows.length} records loaded, {filtered.length} matching).
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Button type="button" variant="secondary" size="sm" disabled={verifyingAll} onClick={handleVerifyAll}>
            {verifyingAll ? "Verifying..." : "Verify All (with Source)"}
          </Button>
          <Button type="button" variant="secondary" size="sm" disabled={syncingCsv} onClick={handleImportCsv}>
            {syncingCsv ? "Syncing Directory..." : "Sync Official Directory"}
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={() => setAddOpen(true)}>
            + Add Authority Record
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "12px", padding: "16px" }}>
        <input
          type="search"
          className="input"
          placeholder="Search name, email, designation, category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="select" value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
          <option value="">All Punjab Districts</option>
          <option value="STATEWIDE">Statewide (Punjab)</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>{d.district_name}</option>
          ))}
        </select>
        <select className="select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All Authority Types</option>
          {distinctTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select className="select" value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
          <option value="">All Departments</option>
          {distinctDepartments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select className="select" value={verificationFilter} onChange={(e) => setVerificationFilter(e.target.value)}>
          <option value="">All Verification States</option>
          <option value="verified">Verified Only</option>
          <option value="unverified">Unverified / Needs Review</option>
          <option value="rejected">Rejected</option>
        </select>
        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", fontWeight: 600, color: "var(--forest-ink)" }}>
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Show Deactivated
        </label>
      </div>

      {loading ? (
        <LoadingState rows={4} />
      ) : loadError ? (
        <EmptyState title="Failed to load authority directory" description={loadError} actionLabel="Retry" onAction={fetchAuthorities} />
      ) : groupedByDistrict.length === 0 ? (
        <EmptyState
          title="No matching authorities"
          description="Adjust your filters or sync the official Punjab authority directory."
          actionLabel="Sync Official Directory"
          onAction={handleImportCsv}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {groupedByDistrict.map(([districtName, items]) => (
            <div key={districtName} className="card" style={{ padding: "18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "1px solid var(--fog)", paddingBottom: "8px" }}>
                <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                  {districtName}
                </h2>
                <span className="badge status-reported">{items.length} {items.length === 1 ? "authority" : "authorities"}</span>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Authority &amp; Department</th>
                      <th>Type</th>
                      <th>Contact Info</th>
                      <th>Portals</th>
                      <th>Verification</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((auth) => {
                      const isVerified = auth.verification_status === "verified";
                      const isInactive = auth.is_active === false;
                      return (
                        <tr key={auth.id} style={{ opacity: isInactive ? 0.6 : 1 }}>
                          <td>
                            <div style={{ fontWeight: 700, color: "var(--forest-ink)" }}>{auth.authority_name}</div>
                            <div style={{ fontSize: "0.8rem", color: "var(--slate)" }}>
                              {auth.department_name || "Department not linked"}
                            </div>
                          </td>
                          <td style={{ fontSize: "0.84rem" }}>{auth.authority_type}</td>
                          <td style={{ fontSize: "0.84rem" }}>
                            <div>{auth.official_email || <MissingValue label="Email missing" />}</div>
                            <div>{auth.official_phone || auth.official_mobile || <MissingValue label="Phone missing" />}</div>
                          </td>
                          <td style={{ fontSize: "0.82rem" }}>
                            {auth.official_complaint_portal ? (
                              <a href={auth.official_complaint_portal} target="_blank" rel="noreferrer" className="text-link">
                                Complaint Portal ↗
                              </a>
                            ) : (
                              <MissingValue label="No portal" />
                            )}
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                              <span className={`badge ${isVerified ? "status-resolved" : "priority-medium"}`}>
                                {isVerified ? <CheckCircleIcon size={12} /> : <AlertTriangleIcon size={12} />}
                                {auth.verification_status}
                              </span>
                              {auth.source_verification_label && !isVerified && (
                                <span style={{ fontSize: "0.75rem", color: "var(--slate)" }}>
                                  {auth.source_verification_label}
                                </span>
                              )}
                              {isInactive && <span className="badge priority-high">Deactivated</span>}
                            </div>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                              <Button type="button" variant="secondary" size="sm" onClick={() => setViewing(auth)}>
                                Details
                              </Button>
                              <Button type="button" variant="secondary" size="sm" onClick={() => openEdit(auth)}>
                                Edit
                              </Button>
                              <Button type="button" variant="secondary" size="sm" onClick={() => handleToggleActive(auth)}>
                                {isInactive ? "Reactivate" : "Deactivate"}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Details Modal */}
      <Modal open={viewing !== null} onClose={() => setViewing(null)} title={viewing ? viewing.authority_name : "Authority Details"}>
        {viewing && (
          <div style={{ display: "grid", gap: "10px", fontSize: "0.88rem" }}>
            <div><strong>District:</strong> {viewing.district_name || "Statewide (Punjab)"}</div>
            <div><strong>Authority Type:</strong> {viewing.authority_type}</div>
            <div><strong>Department:</strong> {viewing.department_name || <MissingValue />}</div>
            <div><strong>Designation:</strong> {viewing.officer_designation || <MissingValue />}</div>
            <div>
              <strong>Complaint Categories:</strong>{" "}
              {viewing.handled_categories?.length ? viewing.handled_categories.join("; ") : <MissingValue />}
            </div>
            <div><strong>Email:</strong> {viewing.official_email || <MissingValue />}</div>
            <div><strong>Phone:</strong> {viewing.official_phone || <MissingValue />}</div>
            <div><strong>Mobile:</strong> {viewing.official_mobile || <MissingValue />}</div>
            <div><strong>Address:</strong> {viewing.address || <MissingValue />}</div>
            <div>
              <strong>Official Portal:</strong>{" "}
              {viewing.official_website ? (
                <a href={viewing.official_website} target="_blank" rel="noreferrer" className="text-link">{viewing.official_website}</a>
              ) : <MissingValue />}
            </div>
            <div>
              <strong>Complaint Portal:</strong>{" "}
              {viewing.official_complaint_portal ? (
                <a href={viewing.official_complaint_portal} target="_blank" rel="noreferrer" className="text-link">{viewing.official_complaint_portal}</a>
              ) : <MissingValue />}
            </div>
            <div>
              <strong>Source URL:</strong>{" "}
              {viewing.source_url ? (
                <a href={viewing.source_url} target="_blank" rel="noreferrer" className="text-link">{viewing.source_url}</a>
              ) : <MissingValue />}
            </div>
            <div><strong>Verification Status:</strong> {viewing.verification_status} {viewing.source_verification_label ? `(${viewing.source_verification_label})` : ""}</div>
            {viewing.source_note && (
              <div className="card-fog" style={{ padding: "10px", fontSize: "0.82rem" }}>
                <strong>Source Note:</strong> {viewing.source_note}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit / Verify Modal */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing ? `Edit: ${editing.authority_name}` : "Edit Authority"}>
        <form onSubmit={handleSaveAuthority} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="field-group">
            <label htmlFor="edit-desig" className="field-label">Officer Designation</label>
            <input id="edit-desig" type="text" className="input" value={designationInput} onChange={(e) => setDesignationInput(e.target.value)} />
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="edit-phone" className="field-label">Official Phone</label>
              <input id="edit-phone" type="text" className="input" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="edit-mobile" className="field-label">Official Mobile</label>
              <input id="edit-mobile" type="text" className="input" value={mobileInput} onChange={(e) => setMobileInput(e.target.value)} />
            </div>
          </div>
          <div className="field-group">
            <label htmlFor="edit-email" className="field-label">Official Email</label>
            <input id="edit-email" type="email" className="input" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="edit-web" className="field-label">Official Portal URL</label>
              <input id="edit-web" type="url" className="input" value={websiteInput} onChange={(e) => setWebsiteInput(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="edit-portal" className="field-label">Complaint Portal URL</label>
              <input id="edit-portal" type="url" className="input" value={portalInput} onChange={(e) => setPortalInput(e.target.value)} />
            </div>
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="edit-src" className="field-label">Verification Source URL</label>
              <input id="edit-src" type="url" className="input" value={sourceInput} onChange={(e) => setSourceInput(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="edit-ver" className="field-label">Verification Status</label>
              <select
                id="edit-ver"
                className="select"
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value as "verified" | "unverified" | "rejected")}
              >
                <option value="unverified">Unverified</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
          <Button type="submit" variant="primary">Save Changes</Button>
        </form>
      </Modal>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Punjab Authority Record">
        <form onSubmit={handleAddAuthority} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="field-group">
            <label htmlFor="new-auth-name" className="field-label">Official Authority Name</label>
            <input id="new-auth-name" type="text" className="input" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="new-auth-type" className="field-label">Authority Type</label>
              <select id="new-auth-type" className="select" value={newType} onChange={(e) => setNewType(e.target.value)}>
                {AUTHORITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="new-auth-dist" className="field-label">District</label>
              <select id="new-auth-dist" className="select" value={newDistrictId} onChange={(e) => setNewDistrictId(e.target.value)}>
                <option value="">Statewide (Punjab)</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.district_name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="new-auth-dept" className="field-label">Department</label>
              <select id="new-auth-dept" className="select" value={newDepartmentId} onChange={(e) => setNewDepartmentId(e.target.value)}>
                <option value="">Select department (optional)</option>
                {distinctDepartments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="new-auth-desig" className="field-label">Designation</label>
              <input id="new-auth-desig" type="text" className="input" value={newDesignation} onChange={(e) => setNewDesignation(e.target.value)} />
            </div>
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="new-auth-email" className="field-label">Official Email</label>
              <input id="new-auth-email" type="email" className="input" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="new-auth-phone" className="field-label">Official Phone</label>
              <input id="new-auth-phone" type="text" className="input" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
            </div>
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div className="field-group">
              <label htmlFor="new-auth-portal" className="field-label">Complaint Portal URL</label>
              <input id="new-auth-portal" type="url" className="input" value={newPortalUrl} onChange={(e) => setNewPortalUrl(e.target.value)} />
            </div>
            <div className="field-group">
              <label htmlFor="new-auth-src" className="field-label">Official Source URL</label>
              <input id="new-auth-src" type="url" className="input" value={newSourceUrl} onChange={(e) => setNewSourceUrl(e.target.value)} />
            </div>
          </div>
          <Button type="submit" variant="primary">Create Authority Record</Button>
        </form>
      </Modal>
    </div>
  );
}
