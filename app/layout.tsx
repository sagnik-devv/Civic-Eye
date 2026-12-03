import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Gurmukhi } from "next/font/google";
import "./globals.css";
import { CivicEyeProvider } from "@/lib/store";
import { ToastContainer } from "@/components/shared/Toast";
import { CivicAssistantWidget } from "@/components/shared/CivicAssistantWidget";
import { MobileAppShell } from "@/components/shared/MobileAppShell";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
});

const notoGurmukhi = Noto_Sans_Gurmukhi({
  subsets: ["gurmukhi"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-gurmukhi",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-devanagari",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#163300",
};

export const metadata: Metadata = {
  title: "CivicEye Punjab — See the Problem. Drive the Change.",
  description:
    "AI-powered civic intelligence, complaint management, and verified government authority directory exclusively for Punjab, India.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CivicEye",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoGurmukhi.variable} ${notoDevanagari.variable}`}
    >
      <body>
        <CivicEyeProvider>
          {children}
          <MobileAppShell />
          <CivicAssistantWidget />
          <ToastContainer />
        </CivicEyeProvider>
      </body>
    </html>
  );
}
