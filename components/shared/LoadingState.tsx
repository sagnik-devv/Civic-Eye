import React from "react";

export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div style={{ display: "grid", gap: "16px" }} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="card"
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <div className="skeleton" style={{ height: "18px", width: "42%" }} />
          <div className="skeleton" style={{ height: "14px", width: "78%" }} />
          <div className="skeleton" style={{ height: "14px", width: "55%" }} />
        </div>
      ))}
    </div>
  );
}
