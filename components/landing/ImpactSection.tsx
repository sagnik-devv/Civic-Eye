"use client";

import { useCivicEye } from "@/lib/store";
import { MetricCard } from "@/components/shared/MetricCard";
import { SectionHeading } from "@/components/shared/SectionHeading";
import {
  CheckCircleIcon,
  FileTextIcon,
  MapPinIcon,
  ShieldIcon,
} from "@/components/shared/Icons";

export function ImpactSection() {
  const { complaints, districts, authorities, t } = useCivicEye();
  const resolvedCount = complaints.filter(
    (c) => c.status === "RESOLVED" || c.status === "CLOSED"
  ).length;
  const verifiedAuthCount = authorities.filter(
    (a) => a.verification_status === "verified"
  ).length;

  return (
    <section className="section section-dark">
      <div className="container">
        <div style={{ maxWidth: "660px", marginBottom: "40px" }}>
          <SectionHeading
            eyebrow={t.impact.eyebrow}
            title={t.impact.title}
            subtitle="Live counts from your connected CivicEye Punjab PostgreSQL database."
            dark
          />
        </div>

        <div className="grid-4">
          <MetricCard
            dark
            label={t.impact.totalReports}
            value={complaints.length}
            supporting="Visible to your signed-in account"
            icon={<FileTextIcon size={18} />}
          />
          <MetricCard
            dark
            label={t.impact.issuesResolved}
            value={resolvedCount}
            supporting="Verified resolved records"
            icon={<CheckCircleIcon size={18} />}
          />
          <MetricCard
            dark
            label={t.impact.activeZones}
            value={districts.length}
            supporting="Official Punjab districts loaded"
            icon={<MapPinIcon size={18} />}
          />
          <MetricCard
            dark
            label="Verified Authorities"
            value={verifiedAuthCount}
            supporting="Verified in Punjab directory"
            icon={<ShieldIcon size={18} />}
          />
        </div>
      </div>
    </section>
  );
}
