"use client";

import Link from "next/link";
import { CATEGORY_META } from "@/lib/constants";
import { useCivicEye } from "@/lib/store";
import { IssueCategory } from "@/lib/types";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { ScrollReveal } from "@/components/shared/ScrollReveal";
import {
  ArrowRightIcon,
  CameraIcon,
  CategoryIcon,
  CheckCircleIcon,
  MapPinIcon,
  ShieldIcon,
  SparklesIcon,
} from "@/components/shared/Icons";
import { ImpactSection } from "@/components/landing/ImpactSection";
import { LiveActivitySection } from "@/components/landing/LiveActivitySection";

const CATEGORIES = Object.keys(CATEGORY_META) as IssueCategory[];

export default function HomePage() {
  const { t } = useCivicEye();

  const steps = [
    { num: "01", title: t.howItWorks.step1Title, description: t.howItWorks.step1Desc, icon: CameraIcon },
    { num: "02", title: t.howItWorks.step2Title, description: t.howItWorks.step2Desc, icon: SparklesIcon },
    { num: "03", title: t.howItWorks.step3Title, description: t.howItWorks.step3Desc, icon: ShieldIcon },
  ];

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main>
        <section style={{ paddingBlock: "64px 80px" }}>
          <div className="container">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                gap: "44px",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <div className="eyebrow hero-stagger-1">
                  <SparklesIcon size={14} />
                  {t.hero.eyebrow}
                </div>

                <h1 className="display-hero hero-stagger-2">
                  {t.hero.line1}
                  <br />
                  {t.hero.line2}
                  <br />
                  {t.hero.line3Prefix}
                  <span
                    style={{
                      display: "inline-block",
                      backgroundColor: "var(--forest-ink)",
                      color: "var(--lime-voltage)",
                      padding: "4px 16px 8px",
                      borderRadius: "14px",
                    }}
                  >
                    {t.hero.line3Highlight}
                  </span>
                </h1>

                <p className="text-lead hero-stagger-3" style={{ maxWidth: "520px" }}>
                  {t.hero.subtitle}
                </p>

                <div
                  className="hero-stagger-3"
                  style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "6px" }}
                >
                  <Button href="/report" variant="primary" size="lg">
                    {t.hero.ctaPrimary}
                    <ArrowRightIcon size={18} />
                  </Button>
                  <Button href="/districts" variant="secondary" size="lg">
                    {t.hero.ctaSecondary}
                  </Button>
                </div>

                <div
                  className="hero-stagger-4"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "20px",
                    paddingTop: "8px",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    color: "var(--charcoal)",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <CheckCircleIcon size={16} />
                    {t.hero.badgeAi}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <MapPinIcon size={16} />
                    {t.hero.badgeGps}
                  </span>
                </div>
              </div>

              <div className="hero-stagger-4" style={{ position: "relative" }}>
                <div
                  className="panel-large"
                  style={{
                    position: "relative",
                    backgroundColor: "var(--obsidian)",
                    border: "1px solid var(--border-subtle)",
                    aspectRatio: "4 / 3",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/hero-street.svg"
                    alt="Punjab urban street civic intelligence illustration"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />

                  <div
                    style={{
                      position: "absolute",
                      top: "18px",
                      left: "18px",
                      backgroundColor: "rgba(22, 51, 0, 0.92)",
                      color: "#ffffff",
                      padding: "10px 14px",
                      borderRadius: "12px",
                      border: "1px solid rgba(159, 232, 112, 0.35)",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                    }}
                  >
                    <span style={{ color: "var(--lime-voltage)" }}>●</span> {t.hero.overlayDetection}
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      top: "18px",
                      right: "18px",
                      backgroundColor: "#ffffff",
                      color: "var(--forest-ink)",
                      padding: "9px 13px",
                      borderRadius: "12px",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MapPinIcon size={14} />
                    {t.hero.overlayLocation}
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      bottom: "18px",
                      right: "18px",
                      backgroundColor: "var(--lime-voltage)",
                      color: "var(--forest-ink)",
                      padding: "9px 14px",
                      borderRadius: "9999px",
                      fontSize: "0.75rem",
                      fontWeight: 800,
                      letterSpacing: "0.04em",
                    }}
                  >
                    {t.hero.overlayStatus}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="section section-fog">
          <div className="container">
            <ScrollReveal>
              <SectionHeading
                eyebrow={t.howItWorks.eyebrow}
                title={t.howItWorks.title}
                subtitle={t.howItWorks.subtitle}
              />
            </ScrollReveal>

            <div className="grid-3">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <ScrollReveal key={step.num} delayMs={idx * 90}>
                    <div className="card" style={{ height: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "9999px",
                            backgroundColor: "var(--linen-mist)",
                            color: "var(--forest-ink)",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon size={20} />
                        </span>
                        <span style={{ fontWeight: 900, fontSize: "1.25rem", color: "var(--pebble)" }}>
                          {step.num}
                        </span>
                      </div>
                      <h3 style={{ fontSize: "1.35rem", fontWeight: 900, letterSpacing: "-0.02em", color: "var(--forest-ink)" }}>
                        {step.title}
                      </h3>
                      <p style={{ color: "var(--charcoal)", fontSize: "0.95rem" }}>{step.description}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <ScrollReveal>
              <SectionHeading
                eyebrow={t.categories.eyebrow}
                title={t.categories.title}
                subtitle={t.categories.subtitle}
              />
            </ScrollReveal>

            <div className="grid-3">
              {CATEGORIES.map((category, idx) => {
                const meta = CATEGORY_META[category];
                return (
                  <ScrollReveal key={category} delayMs={idx * 60}>
                    <Link
                      href={`/my-reports?category=${encodeURIComponent(category)}`}
                      className="card card-hover"
                      style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", height: "100%" }}
                    >
                      <div style={{ aspectRatio: "16 / 9", backgroundColor: "var(--fog)", overflow: "hidden" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={meta.image}
                          alt={t.categories.names[category]}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      </div>

                      <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span
                            style={{
                              width: "34px",
                              height: "34px",
                              borderRadius: "9999px",
                              backgroundColor: "var(--linen-mist)",
                              color: "var(--forest-ink)",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <CategoryIcon category={category} size={17} />
                          </span>
                          <h3 style={{ fontSize: "1.08rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                            {t.categories.names[category]}
                          </h3>
                        </div>

                        <p style={{ fontSize: "0.9rem", color: "var(--charcoal)", flex: 1 }}>
                          {meta.description}
                        </p>

                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.85rem", fontWeight: 700, color: "var(--forest-ink)", marginTop: "4px" }}>
                          {t.categories.explore}
                          <ArrowRightIcon size={15} />
                        </span>
                      </div>
                    </Link>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        <ImpactSection />
        <LiveActivitySection />

        <section style={{ paddingBottom: "88px" }}>
          <div className="container">
            <div
              className="section-dark panel-large"
              style={{
                padding: "clamp(40px, 6vw, 72px) clamp(24px, 5vw, 64px)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "28px",
              }}
            >
              <div style={{ maxWidth: "600px" }}>
                <span className="eyebrow eyebrow-dark" style={{ marginBottom: "12px" }}>
                  {t.finalCta.eyebrow}
                </span>
                <h2 className="display-section">{t.finalCta.title}</h2>
                <p style={{ color: "rgba(255,255,255,0.8)", marginTop: "14px", fontSize: "1.05rem" }}>
                  {t.finalCta.subtitle}
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                <Button href="/report" variant="primary" size="lg">
                  {t.finalCta.startReporting}
                  <ArrowRightIcon size={18} />
                </Button>
                <Button href="/authorities" variant="secondary" size="lg">
                  {t.finalCta.browseAuthorities}
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
