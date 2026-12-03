"use client";

import { useCivicEye } from "@/lib/store";
import { ComplaintCard } from "@/components/citizen/ComplaintCard";
import { Button } from "@/components/shared/Button";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { EmptyState } from "@/components/shared/EmptyState";
import { ArrowRightIcon, FileTextIcon } from "@/components/shared/Icons";

export function LiveActivitySection() {
  const { complaints, user, t } = useCivicEye();
  const recent = complaints.slice(0, 3);

  return (
    <section className="section">
      <div className="container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "16px",
            marginBottom: "36px",
          }}
        >
          <SectionHeading
            eyebrow={t.liveActivity.eyebrow}
            title={t.liveActivity.title}
            subtitle={t.liveActivity.subtitle}
          />
          <div style={{ marginBottom: "40px" }}>
            <Button href="/my-reports" variant="secondary">
              {t.liveActivity.viewAll}
              <ArrowRightIcon size={16} />
            </Button>
          </div>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            title={user ? "No complaints submitted yet" : "Sign in to view your Punjab complaints"}
            description={
              user
                ? "Submit a civic issue photograph and location to start tracking real-time status updates."
                : "Citizen complaint records are private. Sign in or register to submit and track issues in Punjab."
            }
            actionLabel={user ? t.nav.reportIssue : t.nav.signIn}
            actionHref={user ? "/report" : "/login"}
            icon={<FileTextIcon size={22} />}
          />
        ) : (
          <div className="grid-3">
            {recent.map((complaint) => (
              <ComplaintCard key={complaint.id} complaint={complaint} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
