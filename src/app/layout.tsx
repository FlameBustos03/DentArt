import type { Metadata } from "next";
import { headers } from "next/headers";
import { DM_Sans, Playfair_Display } from "next/font/google";
import { CookieBanner } from "@/components/CookieBanner";
import { CookieConsentProvider } from "@/components/CookieConsentProvider";
import { EmergencyFab } from "@/components/EmergencyFab";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { LocationProvider } from "@/components/LocationProvider";
import { Navbar } from "@/components/Navbar";
import { WhatsAppChip } from "@/components/WhatsAppChip";
import { ROUTE_META } from "@/data/seoMeta";
import { buildSitewideGraph } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/siteUrl";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "optional",
  adjustFontFallback: false,
  fallback: ["Dent Art Serif Fallback", "Times New Roman", "Georgia"],
  // Next 15 turns next/font preloads into React float hints that run after
  // first paint and defeat font-display:optional. The @font-face in the
  // stylesheet is enough; do not also preload.
  preload: false,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "optional",
  adjustFontFallback: false,
  fallback: ["Dent Art Sans Fallback", "Arial", "sans-serif"],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: ROUTE_META["/"].title, template: "%s" },
  description: ROUTE_META["/"].description,
  alternates: { canonical: "/" },
  applicationName: "Dent Art",
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "Dent Art",
    url: "/",
    title: ROUTE_META["/"].title,
    description: ROUTE_META["/"].description,
    images: [{ url: "/brand/dent-art-lockup.png", width: 1125, height: 422, alt: "Dent Art — Atrévete a Sonreír" }],
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await headers();
  return (
    <html lang="es-MX" className={`${playfair.variable} ${dmSans.variable}`}>
      <body className="min-h-screen bg-white pt-[109px] font-sans text-ink-900">
        <JsonLd data={buildSitewideGraph()} />
        <a className="skip-link" href="#main-content">
          Ir al contenido principal
        </a>
        <CookieConsentProvider>
          <LocationProvider>
            <Navbar />
            {children}
            <Footer />
            <WhatsAppChip />
            <EmergencyFab />
            <CookieBanner />
          </LocationProvider>
        </CookieConsentProvider>
      </body>
    </html>
  );
}
