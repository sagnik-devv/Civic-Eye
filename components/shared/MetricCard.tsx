"use client";

import React, { useEffect, useState } from "react";

interface MetricCardProps {
  label: string;
  value: number;
  suffix?: string;
  change?: string;
  positive?: boolean;
  supporting?: string;
  icon?: React.ReactNode;
  dark?: boolean;
}

export function MetricCard({
  label,
  value,
  suffix = "",
  change,
  positive = true,
  supporting,
  icon,
  dark = false,
}: MetricCardProps) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      const raf = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(raf);
    }

    let raf = 0;
    const duration = 650;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div
      className="card"
      style={{
        backgroundColor: dark ? "rgba(255, 255, 255, 0.06)" : "var(--paper)",
        borderColor: dark ? "rgba(159, 232, 112, 0.25)" : "var(--border-subtle)",
        color: dark ? "#ffffff" : "var(--obsidian)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
        <span
          style={{
            fontSize: "0.8125rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: dark ? "rgba(255,255,255,0.75)" : "var(--slate)",
          }}
        >
          {label}
        </span>
        {icon && (
          <span
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "9999px",
              backgroundColor: dark ? "rgba(159, 232, 112, 0.16)" : "var(--linen-mist)",
              color: dark ? "var(--lime-voltage)" : "var(--forest-ink)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {icon}
          </span>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap" }}>
        <span
          style={{
            fontSize: "clamp(2rem, 3vw, 2.6rem)",
            fontWeight: 900,
            letterSpacing: "-0.03em",
            lineHeight: 1,
            color: dark ? "var(--lime-voltage)" : "var(--forest-ink)",
          }}
        >
          {display.toLocaleString()}
          {suffix}
        </span>
        {change && (
          <span
            className="badge"
            style={{
              backgroundColor: positive ? "var(--linen-mist)" : "#fdeced",
              color: positive ? "var(--spruce)" : "var(--alarm-red)",
            }}
          >
            {change}
          </span>
        )}
      </div>

      {supporting && (
        <p
          style={{
            fontSize: "0.8125rem",
            color: dark ? "rgba(255,255,255,0.72)" : "var(--slate)",
          }}
        >
          {supporting}
        </p>
      )}
    </div>
  );
}
