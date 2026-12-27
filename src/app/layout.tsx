import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { launchBlockers, site } from "@/content/site";
import { siteUrl } from "@/lib/http";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", axes: ["opsz"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} · ${site.title}`, template: `%s · ${site.name}` },
  description: site.description,
  // Fuera de los buscadores hasta que se pueda vender
  ...(launchBlockers().length > 0 && { robots: { index: false } }),
  openGraph: { type: "website", locale: "es_ES", siteName: site.name, title: site.title, description: site.description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#1c0302", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
