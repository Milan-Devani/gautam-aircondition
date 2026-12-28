import type { Metadata, Viewport } from "next";
import { Syne, Onest, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "sweetalert2/dist/sweetalert2.min.css";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingWhatsAppButton from "@/components/ui/WhatsAppButton";
import SmoothScrollProvider from "@/components/ui/SmoothScrollProvider";
import CoolingBreeze from "@/components/ui/CoolingBreeze";
import ScrollProgressBar from "@/components/ui/ScrollProgressBar";
import DesktopCursor from "@/components/ui/DesktopCursor";
import ContentMotion from "@/components/ui/ContentMotion";
import { businessConfig } from "@/data/business";
import { buildPageMetadata } from "@/lib/seo";

const syne = Syne({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-syne",
  display: "swap",
});

const onest = Onest({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-onest",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F5F1",
};

export const metadata: Metadata = {
  ...buildPageMetadata({
    title:
      "Gautam Air Condition | The Total Cooling Solution — Ankleshwar & Bharuch",
    description: businessConfig.description,
    path: "/",
  }),
  ...(businessConfig.siteUrl
    ? { metadataBase: new URL(businessConfig.siteUrl) }
    : {}),
  ...(businessConfig.analytics.googleSiteVerification
    ? {
        verification: {
          google: businessConfig.analytics.googleSiteVerification,
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { gaMeasurementId, gtmId } = businessConfig.analytics;

  return (
    <html
      lang="en"
      className={`${syne.variable} ${onest.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh flex flex-col bg-paper text-ink antialiased">
        <SmoothScrollProvider>
          <ContentMotion />
          <ScrollProgressBar />
          <DesktopCursor />
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[400] focus:rounded-control focus:bg-ink focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-plate"
          >
            Skip to main content
          </a>

          <Navbar />
          <div id="main-content" className="flex-1">
            {children}
          </div>
          <Footer />
          <CoolingBreeze />
          <FloatingWhatsAppButton />
        </SmoothScrollProvider>

        {gaMeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaMeasurementId}');`}
            </Script>
          </>
        )}

        {gtmId && (
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        )}
      </body>
    </html>
  );
}
