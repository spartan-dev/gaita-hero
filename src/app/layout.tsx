import type { Metadata, Viewport } from "next";
import { Grenze_Gotisch, Inter } from "next/font/google";
import { SiteBar } from "@/components/site/SiteBar";
import "./globals.css";

const gothic = Grenze_Gotisch({
  variable: "--font-gothic",
  weight: "600",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gaita Hero",
  description:
    "Tablatura de digitación en movimiento para gaita medieval alemana (A/G).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${gothic.variable} ${inter.variable}`}>
      <body>
        <SiteBar />
        {children}
      </body>
    </html>
  );
}
