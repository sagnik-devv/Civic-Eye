"use client";

import { useCivicEye } from "@/lib/store";

export function AnnouncementBar() {
  const { t } = useCivicEye();

  return (
    <div className="announcement-bar" role="banner">
      <span className="announcement-dot" />
      <span>{t.brand.announcement}</span>
      <span
        style={{
          backgroundColor: "rgba(159, 232, 112, 0.2)",
          color: "var(--lime-voltage)",
          padding: "2px 8px",
          borderRadius: "9999px",
          fontSize: "0.68rem",
        }}
      >
        {t.brand.regionBadge}
      </span>
    </div>
  );
}
