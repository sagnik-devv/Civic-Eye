import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CivicEye Punjab",
    short_name: "CivicEye",
    description:
      "AI-powered civic issue reporting and municipal governance platform for Punjab, India.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#163300",
    theme_color: "#163300",
    categories: ["government", "utilities", "social"],
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcuts: [
      {
        name: "Report Civic Issue",
        short_name: "Report",
        url: "/report",
      },
      {
        name: "My Reports",
        short_name: "Reports",
        url: "/my-reports",
      },
      {
        name: "Authority Directory",
        short_name: "Authorities",
        url: "/authorities",
      },
    ],
  };
}
