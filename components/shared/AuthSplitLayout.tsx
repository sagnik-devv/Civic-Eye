"use client";

import React from "react";
import Link from "next/link";

interface AuthSplitLayoutProps {
  eyebrow: string;
  heading: string;
  description: string;
  illustrationSrc: string;
  illustrationAlt: string;
  children: React.ReactNode;
}

export function AuthSplitLayout({
  eyebrow,
  heading,
  description,
  illustrationSrc,
  illustrationAlt,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="auth-split-grid">
      {/* Left Forest Ink Branding & Full-Width Bottom Illustration */}
      <div className="auth-left-panel">
        <div className="auth-left-content">
          <div>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                backgroundColor: "#ffffff",
                padding: "8px 18px",
                borderRadius: "9999px",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/CivicEye Location Marker Logo.png"
                alt="CivicEye Logo"
                style={{
                  height: "34px",
                  width: "auto",
                  objectFit: "contain",
                }}
              />
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              maxWidth: "540px",
            }}
          >
            <span className="eyebrow eyebrow-dark">{eyebrow}</span>
            <h1
              className="display-section"
              style={{
                fontSize: "clamp(2.25rem, 4.2vw, 3.75rem)",
                lineHeight: 0.94,
                color: "var(--lime-voltage)",
              }}
            >
              {heading}
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.86)",
                fontSize: "1.02rem",
                lineHeight: 1.55,
              }}
            >
              {description}
            </p>
          </div>
        </div>

        <div className="auth-illustration">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={illustrationSrc} alt={illustrationAlt} />
        </div>
      </div>

      {/* Right Clean White Login Form Panel */}
      <div className="auth-right-panel">
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            display: "flex",
            flexDirection: "column",
            gap: "22px",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
