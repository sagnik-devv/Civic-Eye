import Link from "next/link";
import { CivicEyeMark } from "./Icons";

interface LogoProps {
  inverted?: boolean;
  href?: string;
}

export function Logo({ inverted = false, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        fontWeight: 900,
        fontSize: "1.125rem",
        letterSpacing: "-0.03em",
        textTransform: "uppercase",
        color: inverted ? "#ffffff" : "var(--forest-ink)",
      }}
    >
      <CivicEyeMark size={28} />
      <span>CIVICEYE</span>
    </Link>
  );
}
