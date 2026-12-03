"use client";

import { useCivicEye } from "@/lib/store";
import { Detection } from "@/lib/types";
import { SparklesIcon } from "@/components/shared/Icons";

interface AIDetectionPanelProps {
  imageUrl: string;
  detection: Detection | null;
  analyzing?: boolean;
}

export function AIDetectionPanel({
  imageUrl,
  detection,
  analyzing = false,
}: AIDetectionPanelProps) {
  const { language, t } = useCivicEye();

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
      <div
        style={{
          position: "relative",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          backgroundColor: "var(--obsidian)",
          minHeight: "240px",
          border: "1px solid var(--border-subtle)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="AI detection preview"
          style={{ width: "100%", height: "100%", maxHeight: "320px", objectFit: "cover" }}
        />

        {analyzing && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "rgba(22, 51, 0, 0.72)",
              color: "#ffffff",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
            }}
          >
            <SparklesIcon size={26} />
            <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>
              Running multilingual AI analysis...
            </span>
          </div>
        )}

        {!analyzing && detection && (
          <div
            style={{
              position: "absolute",
              left: `${detection.boundingBox.x}%`,
              top: `${detection.boundingBox.y}%`,
              width: `${detection.boundingBox.width}%`,
              height: `${detection.boundingBox.height}%`,
              border: "2.5px solid var(--lime-voltage)",
              borderRadius: "8px",
              backgroundColor: "rgba(159, 232, 112, 0.14)",
              pointerEvents: "none",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: "-26px",
                left: 0,
                backgroundColor: "var(--lime-voltage)",
                color: "var(--forest-ink)",
                fontSize: "0.7rem",
                fontWeight: 800,
                padding: "3px 8px",
                borderRadius: "6px",
                whiteSpace: "nowrap",
              }}
            >
              {detection.boundingBox.label} · {detection.confidence}%
            </span>
          </div>
        )}
      </div>

      <div className="card-fog" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span className="eyebrow">
            <SparklesIcon size={14} />
            AI Analysis ({language.toUpperCase()})
          </span>
          <span className="badge status-ai-analysed">
            {analyzing ? "Scanning" : detection ? "Complete" : "Pending"}
          </span>
        </div>

        {analyzing ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div className="skeleton" style={{ height: "22px", width: "60%" }} />
            <div className="skeleton" style={{ height: "14px", width: "85%" }} />
            <div className="skeleton" style={{ height: "14px", width: "70%" }} />
          </div>
        ) : detection ? (
          <>
            <div>
              <div style={{ fontSize: "0.78rem", color: "var(--slate)", fontWeight: 600 }}>
                Detected Category
              </div>
              <div style={{ fontSize: "1.22rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                {t.categories.names[detection.category]}
              </div>
            </div>

            {detection.aiSummary && (
              <div style={{ fontSize: "0.875rem", color: "var(--charcoal)" }}>
                <strong>Summary:</strong> {detection.aiSummary[language]}
              </div>
            )}

            {detection.recommendedAction && (
              <div style={{ fontSize: "0.875rem", color: "var(--spruce)", fontWeight: 600 }}>
                <strong>Recommended Routing:</strong> {detection.recommendedAction[language]}
              </div>
            )}

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: 700, marginBottom: "6px" }}>
                <span>Confidence Score</span>
                <span style={{ color: "var(--spruce)" }}>{detection.confidence}%</span>
              </div>
              <div style={{ height: "8px", borderRadius: "9999px", backgroundColor: "var(--fog)", overflow: "hidden" }}>
                <div style={{ width: `${detection.confidence}%`, height: "100%", backgroundColor: "var(--forest-ink)", borderRadius: "9999px" }} />
              </div>
            </div>

            <div style={{ fontSize: "0.78rem", color: "var(--slate)" }}>
              <strong>Model:</strong> {detection.modelVersion || "Gemini-Multilingual + YOLO (Demo)"}
            </div>
          </>
        ) : (
          <p style={{ color: "var(--slate)", fontSize: "0.9rem" }}>
            Upload an image to preview automated category detection.
          </p>
        )}
      </div>
    </div>
  );
}
