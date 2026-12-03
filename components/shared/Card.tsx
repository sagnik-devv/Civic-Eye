import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "fog" | "mist" | "dark";
  hoverable?: boolean;
  padding?: string;
}

export function Card({
  variant = "default",
  hoverable = false,
  padding,
  className = "",
  style,
  children,
  ...props
}: CardProps) {
  const variantStyles: Record<NonNullable<CardProps["variant"]>, React.CSSProperties> = {
    default: {},
    fog: { backgroundColor: "var(--fog-light)" },
    mist: { backgroundColor: "var(--linen-mist)", borderColor: "rgba(22, 51, 0, 0.14)" },
    dark: { backgroundColor: "var(--forest-ink)", color: "#ffffff", borderColor: "transparent" },
  };

  return (
    <div
      className={`card ${hoverable ? "card-hover" : ""} ${className}`.trim()}
      style={{
        ...variantStyles[variant],
        ...(padding ? { padding } : {}),
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}
