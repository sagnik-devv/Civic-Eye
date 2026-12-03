"use client";

import React from "react";
import Link from "next/link";
import { ApiAuthority, useCivicEye } from "@/lib/store";
import { AlertTriangleIcon, CheckCircleIcon, ShieldIcon } from "./Icons";

interface RecommendedAuthorityCardProps {
  authority: ApiAuthority;
  reason: string;
}

export function RecommendedAuthorityCard({
  authority,
  reason,
}: RecommendedAuthorityCardProps) {
  const { t } = useCivicEye();
  const isVerified = authority.verification_status === "verified";

  return (
    <div
      className="card"
      style={{
        borderColor: "var(--forest-ink)",
        backgroundColor: "var(--paper)",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div className="eyebrow">
          <ShieldIcon size={15} />
          {t.authorityRec.heading}
        </div>
        <span className={`badge ${isVerified ? "status-resolved" : "priority-medium"}`}>
          {isVerified ? <CheckCircleIcon size={13} /> : <AlertTriangleIcon size={13} />}
          {isVerified ? t.common.verified : t.common.unverified}
        </span>
      </div>

      <div>
        <Link
          href={`/authorities/${authority.id}`}
          style={{
            fontSize: "1.18rem",
            fontWeight: 900,
            color: "var(--forest-ink)",
            textDecoration: "underline",
            textUnderlineOffset: "4px",
          }}
        >
          {authority.authority_name}
        </Link>
        {authority.department_name && (
          <p style={{ fontSize: "0.875rem", color: "var(--charcoal)", marginTop: "4px" }}>
            {authority.department_name}
          </p>
        )}
      </div>

      <div className="card-fog" style={{ padding: "14px", display: "grid", gap: "8px", fontSize: "0.875rem" }}>
        <div>
          <strong style={{ color: "var(--forest-ink)" }}>{t.authorityRec.jurisdiction}:</strong>{" "}
          {authority.jurisdiction_description ||
            (authority.district_name
              ? `${authority.district_name} District, Punjab`
              : "Statewide — Punjab, India")}
        </div>
        <div>
          <strong style={{ color: "var(--forest-ink)" }}>{t.authorityRec.whyRecommended}:</strong>{" "}
          {reason}
        </div>
      </div>

      <div className="grid-2" style={{ gap: "12px", fontSize: "0.875rem" }}>
        <div>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--slate)", textTransform: "uppercase" }}>
            {t.authorityRec.phone}
          </div>
          <div style={{ fontWeight: 700, color: authority.official_phone && isVerified ? "var(--forest-ink)" : "var(--slate)", marginTop: "2px" }}>
            {isVerified && authority.official_phone
              ? authority.official_phone
              : t.common.contactNotVerified}
          </div>
        </div>

        <div>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--slate)", textTransform: "uppercase" }}>
            {t.authorityRec.email}
          </div>
          <div style={{ fontWeight: 700, color: authority.official_email && isVerified ? "var(--forest-ink)" : "var(--slate)", marginTop: "2px" }}>
            {isVerified && authority.official_email
              ? authority.official_email
              : t.common.contactNotVerified}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", paddingTop: "6px" }}>
        {isVerified && authority.official_phone && (
          <a href={`tel:${authority.official_phone}`} className="btn btn-primary btn-sm">
            {t.common.call}: {authority.official_phone}
          </a>
        )}
        {isVerified && authority.official_email && (
          <a href={`mailto:${authority.official_email}`} className="btn btn-secondary btn-sm">
            {t.common.email}
          </a>
        )}
        {isVerified && (authority.official_complaint_portal || authority.official_website) && (
          <a
            href={authority.official_complaint_portal || authority.official_website || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            {t.common.openPortal} ↗
          </a>
        )}
      </div>
    </div>
  );
}
