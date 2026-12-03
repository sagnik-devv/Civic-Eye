import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Gurmukhi } from "next/font/google";
import "./globals.css";
import { CivicEyeProvider } from "@/lib/store";
import { ToastContainer } from "@/components/shared/Toast";
import { CivicAssistantWidget } from "@/components/shared/CivicAssistantWidget";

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

export const metadata: Metadata = {
  title: "CivicEye Punjab — See the Problem. Drive the Change.",
  description:
    "AI-powered civic intelligence, complaint management, and verified government authority directory exclusively for Punjab, India.",
  icons: {
    icon: "/assets/Forest Green Eye Location Pin Logo.png",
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
          <CivicAssistantWidget />
          <ToastContainer />
        </CivicEyeProvider>
      </body>
    </html>
  );
}
