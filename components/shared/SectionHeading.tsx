import React from "react";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  dark?: boolean;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  dark = false,
}: SectionHeadingProps) {
  return (
    <div
      style={{
        textAlign: align,
        maxWidth: align === "center" ? "740px" : "680px",
        marginInline: align === "center" ? "auto" : undefined,
        marginBottom: "40px",
      }}
    >
      {eyebrow && (
        <div
          className={`eyebrow ${dark ? "eyebrow-dark" : ""}`}
          style={{ marginBottom: "14px", justifyContent: align === "center" ? "center" : "flex-start" }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: "var(--lime-voltage)",
              display: "inline-block",
            }}
          />
          {eyebrow}
        </div>
      )}
      <h2 className="display-section" style={{ marginBottom: subtitle ? "16px" : 0 }}>
        {title}
      </h2>
      {subtitle && (
        <p
          className="text-lead"
          style={{ color: dark ? "rgba(255,255,255,0.82)" : "var(--charcoal)" }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
