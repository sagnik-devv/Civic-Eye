"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";
import { Button } from "@/components/shared/Button";
import { Modal } from "@/components/shared/Modal";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { SearchBar } from "@/components/shared/SearchBar";

interface StaffRow {
  id: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  employee_id: string | null;
  designation: string;
  department_name: string | null;
  district_name: string | null;
  availability_status: string;
  active_workload: number;
  maximum_active_workload: number;
  is_active: boolean;
}

export default function AdminStaffPage() {
  const { districts, departments, authorities, addToast } = useCivicEye();
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [designation, setDesignation] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [authorityId, setAuthorityId] = useState("");
  const [maxWorkload, setMaxWorkload] = useState(10);

  const loadStaff = async () => {
    const params = new URLSearchParams({ per_page: "50" });
    if (search.trim()) params.set("search", search.trim());
    const res = await apiRequest<{ staff: StaffRow[] }>(`/admin/staff?${params.toString()}`);
    setStaff(res.data.staff || []);
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ per_page: "50" });
    if (search.trim()) params.set("search", search.trim());
    apiRequest<{ staff: StaffRow[] }>(`/admin/staff?${params.toString()}`)
      .then((res) => {
        if (active) setStaff(res.data.staff || []);
      })
      .catch(() => {
        if (active) setStaff([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/admin/staff", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          phone_number: phone.trim() || undefined,
          password,
          employee_id: employeeId.trim() || undefined,
          designation: designation.trim(),
          district_id: districtId || undefined,
          department_id: departmentId || undefined,
          authority_id: authorityId || undefined,
          maximum_active_workload: maxWorkload,
        }),
      });
      addToast("Staff account created.", "success");
      setCreateOpen(false);
      setFullName("");
      setEmail("");
      setPassword("");
      setDesignation("");
      await loadStaff();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create staff.", "error");
    }
  };

  const toggleAvailability = async (row: StaffRow, next: string) => {
    try {
      await apiRequest(`/admin/staff/${row.id}/availability`, {
        method: "PATCH",
        body: JSON.stringify({ availability_status: next }),
      });
      addToast(`${row.full_name} marked ${next}.`, "success");
      await loadStaff();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Update failed.", "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
          Registered Staff &amp; Officers
        </h1>
        <Button type="button" variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          + Create Staff Account
        </Button>
      </div>

      <div className="card" style={{ padding: "16px" }}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search staff name, email, designation, or employee ID..." />
      </div>

      {loading ? (
        <LoadingState rows={3} />
      ) : staff.length === 0 ? (
        <EmptyState
          title="No registered staff yet"
          description="Create genuine officer accounts so automatic and manual complaint assignment can route work."
          actionLabel="+ Create Staff Account"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Designation</th>
                <th>District</th>
                <th>Department</th>
                <th>Workload</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link href={`/admin/staff/${s.id}`} style={{ fontWeight: 700, color: "var(--forest-ink)" }}>
                      {s.full_name}
                    </Link>
                    <div style={{ fontSize: "0.75rem", color: "var(--slate)" }}>{s.email}</div>
                  </td>
                  <td>{s.designation}</td>
                  <td>{s.district_name || "Statewide"}</td>
                  <td>{s.department_name || "—"}</td>
                  <td style={{ fontWeight: 700 }}>{s.active_workload} / {s.maximum_active_workload}</td>
                  <td>
                    <select
                      className="select"
                      value={s.availability_status}
                      onChange={(e) => toggleAvailability(s, e.target.value)}
                      style={{ width: "auto", padding: "6px 10px", fontSize: "0.8rem" }}
                    >
                      <option value="available">available</option>
                      <option value="busy">busy</option>
                      <option value="unavailable">unavailable</option>
                      <option value="inactive">inactive</option>
                    </select>
                  </td>
                  <td>
                    <Link href={`/admin/staff/${s.id}`} className="btn btn-secondary btn-sm">
                      View Profile
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Registered Staff Account">
        <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input className="input" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <input className="input" type="email" placeholder="Official Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Initial Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="grid-2" style={{ gap: "10px" }}>
            <input className="input" placeholder="Designation (e.g. Junior Engineer)" value={designation} onChange={(e) => setDesignation(e.target.value)} required />
            <input className="input" placeholder="Employee ID (optional)" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} />
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <input className="input" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className="input" type="number" min={1} max={100} placeholder="Max Workload" value={maxWorkload} onChange={(e) => setMaxWorkload(Number(e.target.value))} />
          </div>
          <select className="select" value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
            <option value="">Statewide / Unscoped District</option>
            {districts.map((d) => <option key={d.id} value={d.id}>{d.district_name}</option>)}
          </select>
          <select className="select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">Any Department</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
          </select>
          <select className="select" value={authorityId} onChange={(e) => setAuthorityId(e.target.value)}>
            <option value="">Authority (Optional)</option>
            {authorities.map((a) => <option key={a.id} value={a.id}>{a.authority_name}</option>)}
          </select>
          <Button type="submit" variant="primary">Create Staff Account</Button>
        </form>
      </Modal>
    </div>
  );
}
