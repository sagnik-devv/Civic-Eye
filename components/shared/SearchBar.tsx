"use client";

import { SearchIcon } from "./Icons";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search complaints, IDs, or localities...",
}: SearchBarProps) {
  return (
    <div style={{ position: "relative", flex: "1 1 240px", minWidth: "200px" }}>
      <span
        style={{
          position: "absolute",
          left: "14px",
          top: "50%",
          transform: "translateY(-50%)",
          color: "var(--slate)",
          pointerEvents: "none",
        }}
      >
        <SearchIcon size={17} />
      </span>
      <input
        type="search"
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        style={{ paddingLeft: "40px" }}
      />
    </div>
  );
}
