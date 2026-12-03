"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { useCivicEye } from "@/lib/store";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { t } = useCivicEye();
  const [mobileOpen, setMobileOpen] = useState(false);

  let title = t.dashboard.overviewTitle;
  let subtitle = t.dashboard.overviewSub;

  if (pathname.startsWith("/dashboard/complaints/")) {
    title = "COMPLAINT TRIAGE & DISPATCH";
    subtitle = "Review multilingual AI detection, Punjab jurisdiction, and update status.";
  } else if (pathname.startsWith("/dashboard/complaints")) {
    title = t.dashboard.complaintsTitle;
    subtitle = "Search, filter by Punjab district, prioritize, and route incoming reports.";
  } else if (pathname.startsWith("/dashboard/map")) {
    title = t.dashboard.mapTitle;
    subtitle = "Spatial distribution of active civic hazards across Punjab, India.";
  } else if (pathname.startsWith("/dashboard/analytics")) {
    title = t.dashboard.analyticsTitle;
    subtitle = "Resolution velocity, district hotspots, and department SLA performance.";
  } else if (pathname.startsWith("/dashboard/departments")) {
    title = t.dashboard.departmentsTitle;
    subtitle = "Workload distribution across Punjab municipal & state engineering divisions.";
  } else if (pathname.startsWith("/dashboard/directory-management")) {
    title = t.dashboard.directoryMgmtTitle;
    subtitle = "Verify Punjab authority contacts, update portals, and review routing flags.";
  } else if (pathname.startsWith("/dashboard/settings")) {
    title = t.dashboard.settingsTitle;
    subtitle = "Configure AI triage thresholds, alerts, and Punjab demonstration state.";
  }

  return (
    <div className="dashboard-shell">
      <DashboardSidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="dashboard-main">
        <DashboardHeader
          title={title}
          subtitle={subtitle}
          onMenuOpen={() => setMobileOpen(true)}
        />
        <div className="dashboard-content">{children}</div>
      </div>
    </div>
  );
}
