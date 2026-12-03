"use client";

import { PUNJAB_HELPLINES } from "@/lib/data/helplines";
import { useCivicEye } from "@/lib/store";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { AlertTriangleIcon, CheckCircleIcon } from "@/components/shared/Icons";

const FAQS = [
  {
    q: "How do I report a civic issue in Punjab?",
    a: "Click 'Report an Issue', upload a photograph, let the multilingual AI classify the hazard, select your Punjab district and local body, and submit.",
  },
  {
    q: "Can I submit complaints in Punjabi or Hindi?",
    a: "Yes. Use the EN | ਪੰਜਾਬੀ | हिन्दी selector in the top bar. CivicEye preserves your original submission language while supporting translated views for municipal staff.",
  },
  {
    q: "Why do some authorities say 'Contact information not yet verified'?",
    a: "CivicEye never fabricates phone numbers or emails. Unverified district or local-body contacts are explicitly marked until confirmed against official Punjab government directories.",
  },
];

export default function HelpPage() {
  const { t } = useCivicEye();

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh" }}>
        <div className="container" style={{ maxWidth: "960px", display: "flex", flexDirection: "column", gap: "28px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
            <div>
              <span className="eyebrow">{t.helpPage.eyebrow}</span>
              <h1 className="display-section" style={{ marginTop: "8px", fontSize: "clamp(2rem, 4vw, 3rem)" }}>
                {t.helpPage.title}
              </h1>
              <p className="text-lead" style={{ marginTop: "10px" }}>
                {t.helpPage.subtitle}
              </p>
            </div>
            <LanguageToggle />
          </div>

          {/* Emergency Disclaimer */}
          <div
            className="card"
            style={{
              backgroundColor: "#fdeced",
              borderColor: "var(--alarm-red)",
              color: "#7a1116",
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
            }}
          >
            <AlertTriangleIcon size={22} />
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>
              {t.helpPage.emergencyDisclaimer}
            </p>
          </div>

          {/* Verified Helplines */}
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--forest-ink)", marginBottom: "14px" }}>
              Verified Punjab Emergency &amp; Utility Helplines
            </h2>
            <div className="grid-2">
              {PUNJAB_HELPLINES.map((hl) => (
                <div key={hl.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <span
                      className={`badge ${
                        hl.category === "Emergency" ? "priority-critical" : "status-verified"
                      }`}
                    >
                      {hl.category}
                    </span>
                    <span className="badge status-resolved">
                      <CheckCircleIcon size={12} />
                      {hl.availability}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px" }}>
                    <h3 style={{ fontSize: "1.08rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                      {hl.serviceName}
                    </h3>
                    <a
                      href={`tel:${hl.number}`}
                      style={{
                        fontSize: "1.4rem",
                        fontWeight: 900,
                        color: "var(--forest-ink)",
                        backgroundColor: "var(--lime-voltage)",
                        padding: "4px 12px",
                        borderRadius: "9999px",
                      }}
                    >
                      {hl.number}
                    </a>
                  </div>

                  <p style={{ fontSize: "0.875rem", color: "var(--charcoal)" }}>{hl.purpose}</p>
                  <div style={{ fontSize: "0.75rem", color: "var(--slate)" }}>
                    Source: {hl.source} · Verified {hl.verificationDate}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--forest-ink)" }}>
              {t.helpPage.faqTitle}
            </h2>
            {FAQS.map((item) => (
              <div key={item.q} className="card-fog" style={{ padding: "16px" }}>
                <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                  {item.q}
                </h3>
                <p style={{ fontSize: "0.9rem", color: "var(--charcoal)", marginTop: "6px" }}>
                  {item.a}
                </p>
              </div>
            ))}

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", paddingTop: "6px" }}>
              <Button href="/report" variant="primary">
                {t.nav.reportIssue}
              </Button>
              <Button href="/authorities" variant="secondary">
                {t.nav.authorities}
              </Button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
