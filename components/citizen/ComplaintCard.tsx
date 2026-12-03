"use client";

import Link from "next/link";
import { CATEGORY_META } from "@/lib/constants";
import { ApiComplaint, useCivicEye } from "@/lib/store";
import { IssueCategory } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badge";
import { MapPinIcon, ClockIcon } from "@/components/shared/Icons";

interface ComplaintCardProps {
  complaint: ApiComplaint;
  href?: string;
}

export function ComplaintCard({ complaint, href }: ComplaintCardProps) {
  const { t } = useCivicEye();
  const target = href || `/my-reports/${complaint.id}`;
  const catMeta = CATEGORY_META[complaint.category as IssueCategory];
  const categoryLabel =
    (t.categories.names as Record<string, string>)[complaint.category] ||
    complaint.category;

  return (
    <Link
      href={target}
      className="card card-hover"
      style={{
        padding: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <div
        style={{
          position: "relative",
          aspectRatio: "16 / 10",
          backgroundColor: "var(--fog)",
          overflow: "hidden",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={catMeta?.image || "/images/cat-infra.svg"}
          alt={complaint.title}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            backgroundColor: "rgba(22, 51, 0, 0.9)",
            color: "#ffffff",
            fontSize: "0.72rem",
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: "9999px",
            letterSpacing: "0.04em",
          }}
        >
          {complaint.complaint_number}
        </div>
        <div style={{ position: "absolute", top: "12px", right: "12px" }}>
          <PriorityBadge priority={complaint.priority} />
        </div>
      </div>

      <div
        style={{
          padding: "18px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "var(--spruce)",
            }}
          >
            {categoryLabel}
          </span>
          <StatusBadge status={complaint.status} />
        </div>

        <h3
          style={{
            fontSize: "1.02rem",
            fontWeight: 700,
            color: "var(--forest-ink)",
            lineHeight: 1.35,
          }}
        >
          {complaint.title}
        </h3>

        <div
          style={{
            marginTop: "auto",
            paddingTop: "12px",
            borderTop: "1px solid var(--fog)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "0.8rem",
            color: "var(--slate)",
            gap: "8px",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <MapPinIcon size={14} />
            {complaint.locality ? `${complaint.locality}, ` : ""}
            {complaint.district_name || "Punjab"}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <ClockIcon size={14} />
            {formatRelativeTime(complaint.created_at)}
          </span>
        </div>
      </div>
    </Link>
  );
}
