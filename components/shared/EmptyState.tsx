import React from "react";
import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div
      className="card-fog"
      style={{
        textAlign: "center",
        padding: "56px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
      }}
    >
      {icon && (
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "9999px",
            backgroundColor: "var(--linen-mist)",
            color: "var(--forest-ink)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "4px",
          }}
        >
          {icon}
        </div>
      )}
      <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--forest-ink)" }}>
        {title}
      </h3>
      <p style={{ maxWidth: "420px", color: "var(--slate)", fontSize: "0.9375rem" }}>
        {description}
      </p>
      {actionLabel && (
        <div style={{ marginTop: "8px" }}>
          {actionHref ? (
            <Button href={actionHref} variant="primary">
              {actionLabel}
            </Button>
          ) : (
            <Button onClick={onAction} variant="secondary">
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
