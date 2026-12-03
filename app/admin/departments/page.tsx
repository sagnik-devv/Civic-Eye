"use client";

import React, { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";
import { Button } from "@/components/shared/Button";
import { Modal } from "@/components/shared/Modal";
import { EmptyState } from "@/components/shared/EmptyState";

export default function AdminDepartmentsPage() {
  const { departments, refreshPublicData, addToast } = useCivicEye();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Road Damage");
  const [website, setWebsite] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/departments", {
        method: "POST",
        body: JSON.stringify({
          department_name: name.trim(),
          department_category: category,
          official_website: website.trim() || undefined,
          source_url: sourceUrl.trim() || undefined,
        }),
      });
      addToast("Department created.", "success");
      setName("");
      setOpen(false);
      await refreshPublicData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create department.", "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
          Departments ({departments.length})
        </h1>
        <Button type="button" variant="primary" size="sm" onClick={() => setOpen(true)}>
          + Add Department
        </Button>
      </div>

      {departments.length === 0 ? (
        <EmptyState
          title="No departments recorded"
          description="Add official Punjab municipal or state departments with source URLs."
          actionLabel="+ Add Department"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid-3">
          {departments.map((d) => (
            <div key={d.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <span className={`badge ${d.verification_status === "verified" ? "status-resolved" : "priority-medium"}`}>
                {d.verification_status}
              </span>
              <h2 style={{ fontSize: "1.08rem", fontWeight: 800, color: "var(--forest-ink)" }}>{d.department_name}</h2>
              <div style={{ fontSize: "0.85rem", color: "var(--slate)" }}>Category: {d.department_category}</div>
              {d.official_website && (
                <a href={d.official_website} target="_blank" rel="noopener noreferrer" className="text-link" style={{ fontSize: "0.85rem" }}>
                  {d.official_website} ↗
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add Official Department">
        <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input className="input" placeholder="Department Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="input" placeholder="Primary Category (e.g. Road Damage)" value={category} onChange={(e) => setCategory(e.target.value)} required />
          <input className="input" type="url" placeholder="Official Website (optional)" value={website} onChange={(e) => setWebsite(e.target.value)} />
          <input className="input" type="url" placeholder="Verification Source URL (optional)" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} />
          <Button type="submit" variant="primary">Create Department</Button>
        </form>
      </Modal>
    </div>
  );
}
