import Link from "next/link";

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
        textDecoration: "none",
        ...(inverted
          ? {
              backgroundColor: "rgba(255, 255, 255, 0.96)",
              padding: "5px 12px",
              borderRadius: "10px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.14)",
            }
          : {}),
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/CivicEye Location Marker Logo.png"
        alt="CivicEye Punjab"
        style={{
          height: inverted ? "26px" : "34px",
          width: "auto",
          objectFit: "contain",
          display: "block",
        }}
      />
    </Link>
  );
}
