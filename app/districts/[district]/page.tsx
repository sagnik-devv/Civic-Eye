"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { PUNJAB_DISTRICTS } from "@/lib/data/punjab-districts";
import { ApiAuthority, ApiDistrict, useCivicEye } from "@/lib/store";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { MetricCard } from "@/components/shared/MetricCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { AlertTriangleIcon, CheckCircleIcon, ClockIcon, FileTextIcon } from "@/components/shared/Icons";

const MapView = dynamic(
  () => import("@/components/maps/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: "320px" }} />,
  }
);

interface DistrictStatsPayload {
  district: ApiDistrict;
  statistics: {
    total_complaints: number;
    open_complaints: number;
    resolved_complaints: number;
    high_priority_complaints: number;
  };
}

export default function DistrictDetailPage() {
  const params = useParams<{ district: string }>();
  const { complaints, t } = useCivicEye();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DistrictStatsPayload | null>(null);
  const [authorities, setAuthorities] = useState<ApiAuthority[]>([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [statRes, authRes] = await Promise.all([
          apiRequest<DistrictStatsPayload>(`/districts/${params.district}/statistics`, { auth: false }),
          apiRequest<{ authorities: ApiAuthority[] }>(`/districts/${params.district}/authorities`, { auth: false }),
        ]);
        setData(statRes.data);
        setAuthorities(authRes.data.authorities || []);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.district]);

  const geoRef = data
    ? PUNJAB_DISTRICTS.find(
        (d) => d.name.toLowerCase() === data.district.district_name.toLowerCase()
      )
    : undefined;

  const districtComplaints = data
    ? complaints.filter((c) => c.district_id === data.district.id)
    : [];

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <Link href="/districts" className="text-link">
            ← All 23 Punjab Districts
          </Link>

          {loading ? (
            <LoadingState rows={3} />
          ) : !data ? (
            <EmptyState
              title="District not found"
              description="The requested Punjab district could not be loaded."
              actionLabel="Back to Punjab Districts"
              actionHref="/districts"
            />
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
                <div>
                  <h1 className="display-section" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
                    {data.district.district_name}, PUNJAB.
                  </h1>
                  <p className="text-muted">Real PostgreSQL statistics for {data.district.district_name}</p>
                </div>
                <Button href={`/report?district=${encodeURIComponent(data.district.district_name)}`} variant="primary">
                  {t.districtsPage.reportInDistrict}
                </Button>
              </div>

              <div className="grid-4">
                <MetricCard label="Total Reports" value={data.statistics.total_complaints} icon={<FileTextIcon size={18} />} />
                <MetricCard label="Open" value={data.statistics.open_complaints} icon={<ClockIcon size={18} />} />
                <MetricCard label="High / Critical" value={data.statistics.high_priority_complaints} positive={false} icon={<AlertTriangleIcon size={18} />} />
                <MetricCard label="Resolved" value={data.statistics.resolved_complaints} icon={<CheckCircleIcon size={18} />} />
              </div>

              <div className="grid-2">
                <div className="card">
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)", marginBottom: "14px" }}>
                    {data.district.district_name} Map
                  </h2>
                  <MapView
                    center={geoRef ? [geoRef.latitude, geoRef.longitude] : undefined}
                    zoom={11}
                    height="320px"
                    complaints={districtComplaints}
                  />
                </div>

                <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                    Authorities in {data.district.district_name}
                  </h2>
                  {authorities.length === 0 ? (
                    <p className="text-muted">No verified authorities recorded for this district yet.</p>
                  ) : (
                    authorities.map((a) => (
                      <Link key={a.id} href={`/authorities/${a.id}`} className="card-fog" style={{ padding: "12px" }}>
                        <div style={{ fontWeight: 700, color: "var(--forest-ink)" }}>{a.authority_name}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--slate)" }}>
                          {a.authority_type} · {a.verification_status}
                        </div>
                      </Link>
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
