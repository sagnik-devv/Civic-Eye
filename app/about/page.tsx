import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { ArrowRightIcon, ShieldIcon, SparklesIcon, MapPinIcon } from "@/components/shared/Icons";

const ARCHITECTURE_ITEMS = [
  {
    layer: "Computer Vision",
    tech: "YOLO Object Detection (SageMaker / EC2)",
    detail: "Classifies road damage, open drains, waste piles, and streetlight outages with bounding-box telemetry.",
  },
  {
    layer: "API & Compute",
    tech: "Python Flask + AWS Lambda & API Gateway",
    detail: "Handles complaint ingestion, duplicate geo-clustering, and department SLA routing.",
  },
  {
    layer: "Storage & Data",
    tech: "PostgreSQL + Amazon S3",
    detail: "Stores spatial complaint records, timeline audits, and presigned before/after photo evidence.",
  },
  {
    layer: "Identity & Alerts",
    tech: "Amazon Cognito + Amazon SNS + Location Service",
    detail: "Role-based citizen/authority authentication, real-time SMS/push alerts, and reverse geocoding.",
  },
];

export default function AboutPage() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main>
        <section className="section">
          <div className="container">
            <div style={{ maxWidth: "780px" }}>
              <div className="eyebrow" style={{ marginBottom: "14px" }}>
                <SparklesIcon size={14} />
                About CivicEye
              </div>
              <h1 className="display-section" style={{ marginBottom: "20px" }}>
                BUILT FOR TRANSPARENT, ACCOUNTABLE CITIES.
              </h1>
              <p className="text-lead">
                CivicEye bridges the gap between everyday citizens who spot urban hazards
                and the municipal departments tasked with fixing them. By combining
                smartphone photography, automated hazard classification, and spatial
                analytics, CivicEye eliminates guesswork and speeds up resolution.
              </p>
            </div>

            <div className="grid-3" style={{ marginTop: "48px" }}>
              <div className="card-fog">
                <SparklesIcon size={22} />
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)", marginTop: "12px" }}>
                  AI-Assisted Triage
                </h2>
                <p style={{ color: "var(--charcoal)", fontSize: "0.92rem", marginTop: "8px" }}>
                  Automated detection tags issue categories and severity immediately,
                  reducing manual sorting for ward control rooms.
                </p>
              </div>
              <div className="card-fog">
                <MapPinIcon size={22} />
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)", marginTop: "12px" }}>
                  Spatial Intelligence
                </h2>
                <p style={{ color: "var(--charcoal)", fontSize: "0.92rem", marginTop: "8px" }}>
                  GPS-verified pins cluster duplicate reports in the same corridor so
                  crews fix root causes instead of chasing tickets.
                </p>
              </div>
              <div className="card-fog">
                <ShieldIcon size={22} />
                <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)", marginTop: "12px" }}>
                  End-to-End Audit Trail
                </h2>
                <p style={{ color: "var(--charcoal)", fontSize: "0.92rem", marginTop: "8px" }}>
                  Every status transition from Reported to Resolved is logged with
                  timestamps, department ownership, and completion photos.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-dark">
          <div className="container">
            <SectionHeading
              eyebrow="Cloud-Ready Architecture"
              title="DESIGNED FOR PRODUCTION SCALE."
              subtitle="This frontend is structured with an isolated service layer ready to connect to a Flask, YOLO, PostgreSQL, and AWS infrastructure stack."
              dark
            />

            <div className="grid-2">
              {ARCHITECTURE_ITEMS.map((item) => (
                <div
                  key={item.layer}
                  className="card"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.06)",
                    borderColor: "rgba(159,232,112,0.25)",
                    color: "#ffffff",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: "var(--lime-voltage)",
                    }}
                  >
                    {item.layer}
                  </span>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: 800, marginTop: "6px" }}>
                    {item.tech}
                  </h3>
                  <p style={{ color: "rgba(255,255,255,0.78)", fontSize: "0.92rem", marginTop: "8px" }}>
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <div style={{ marginTop: "40px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Button href="/report" variant="primary" size="lg">
                Report an Issue
                <ArrowRightIcon size={18} />
              </Button>
              <Button href="/dashboard" variant="secondary" size="lg">
                Open Authority Dashboard
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
