"use client";

import React from "react";
import Link from "next/link";
import { useCivicEye } from "@/lib/store";

export default function AdminDistrictsPage() {
  const { districts } = useCivicEye();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h1 style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--forest-ink)" }}>
        Punjab Districts ({districts.length})
      </h1>
      <div className="grid-3">
        {districts.map((d) => (
          <Link key={d.id} href={`/districts/${d.id}`} className="card card-hover" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 800, color: "var(--forest-ink)" }}>{d.district_name}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--slate)" }}>{d.state}</div>
            </div>
            <span className="badge status-resolved">{d.verification_status}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
