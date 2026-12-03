"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiAuthority, useCivicEye } from "@/lib/store";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { AlertTriangleIcon, CheckCircleIcon, ShieldIcon } from "@/components/shared/Icons";

export default function AuthorityProfilePage() {
  const params = useParams<{ id: string }>();
  const { t } = useCivicEye();
  const [authority, setAuthority] = useState<ApiAuthority | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ authority: ApiAuthority }>(`/authorities/${params.id}`, { auth: false })
      .then((res) => setAuthority(res.data.authority))
      .catch(() => setAuthority(null))
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <div className="container" style={{ maxWidth: "920px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <Link href="/authorities" className="text-link">
            ← {t.authoritiesPage.title}
          </Link>

          {loading ? (
            <LoadingState rows={2} />
          ) : !authority ? (
            <EmptyState
              title="Authority record not found"
              description="The requested Punjab authority profile could not be found."
              actionLabel="Back to Authority Directory"
              actionHref="/authorities"
            />
          ) : (
            <>
              <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <span className="badge status-assigned">{authority.authority_type}</span>
                  <span className={`badge ${authority.verification_status === "verified" ? "status-resolved" : "priority-medium"}`}>
                    {authority.verification_status === "verified" ? (
                      <CheckCircleIcon size={13} />
                    ) : (
                      <AlertTriangleIcon size={13} />
                    )}
                    {authority.verification_status}
                  </span>
                </div>

                <h1 style={{ fontSize: "clamp(1.5rem, 3vw, 2.2rem)", fontWeight: 900, color: "var(--forest-ink)" }}>
                  {authority.authority_name}
                </h1>
                {authority.department_name && (
                  <p style={{ color: "var(--charcoal)", fontSize: "1rem" }}>{authority.department_name}</p>
                )}
              </div>

              <div className="grid-2">
                <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "0.92rem" }}>
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                    Contact Information
                  </h2>
                  <div>
                    <strong>{t.authorityRec.phone}:</strong>{" "}
                    {authority.verification_status === "verified" && authority.official_phone
                      ? authority.official_phone
                      : t.common.contactNotVerified}
                  </div>
                  <div>
                    <strong>{t.authorityRec.email}:</strong>{" "}
                    {authority.verification_status === "verified" && authority.official_email
                      ? authority.official_email
                      : t.common.contactNotVerified}
                  </div>
                  <div>
                    <strong>Address:</strong> {authority.address || t.common.contactNotVerified}
                  </div>
                  <div>
                    <strong>Working Hours:</strong> {authority.working_hours || t.common.contactNotVerified}
                  </div>
                </div>

                <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "0.92rem" }}>
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                    Jurisdiction &amp; Verification
                  </h2>
                  <div>
                    <strong>{t.authorityRec.jurisdiction}:</strong>{" "}
                    {authority.jurisdiction_description || authority.district_name || "Statewide — Punjab"}
                  </div>
                  <div>
                    <strong>Officer:</strong>{" "}
                    {authority.officer_name || t.common.contactNotVerified}{" "}
                    {authority.officer_designation ? `(${authority.officer_designation})` : ""}
                  </div>
                  <div>
                    <strong>Source URL:</strong>{" "}
                    {authority.source_url ? (
                      <a href={authority.source_url} target="_blank" rel="noopener noreferrer" className="text-link">
                        {authority.source_url} ↗
                      </a>
                    ) : (
                      t.common.contactNotVerified
                    )}
                  </div>
                  <div>
                    <strong>Last Verified:</strong>{" "}
                    {authority.last_verified_at ? authority.last_verified_at.slice(0, 10) : "Pending verification"}
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShieldIcon size={18} />
                  Handled Categories
                </h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {authority.handled_categories.length === 0 ? (
                    <span className="text-muted">No categories specified.</span>
                  ) : (
                    authority.handled_categories.map((cat) => (
                      <span key={cat} className="badge status-ai-analysed">
                        {cat}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
