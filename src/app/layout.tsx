import { Geist, Geist_Mono, Noto_Sans, Playfair_Display } from "next/font/google";
import type { Metadata, Viewport } from "next";
import Script from "next/script";

import "./globals.css";
import Navbar from "@/components/Navbar";
import LayoutWrapper from "@/components/LayoutWrapper";
import { cn } from "@/lib/utils";
import { siteOrigin } from "@/lib/seo/site";
import SiteIdentitySchema from "@/components/seo/SiteIdentitySchema";

const playfairDisplayHeading = Playfair_Display({subsets:['latin'],variable:'--font-heading'});

const notoSans = Noto_Sans({subsets:['latin'],variable:'--font-sans'});

// Keep RootLayout JSX identical for approved Real Estate protection.
// The legacy body-font binding now uses the site-wide Noto Sans family.
const cinzel = notoSans;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Explicit physical-device viewport; prevents narrow Android screens falling
// back to a virtual desktop canvas with three unreadable tiny pillar cards.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Public search visibility is opt-in: preview and unreleased production stay noindex.
const publicLaunch = process.env.VERCEL_ENV === "production" &&
  process.env.GTH_PUBLIC_LAUNCH_ENABLED === "true";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  applicationName: "GTH PRO Global",
  icons: { apple: [{ url: "/app-icon/180", sizes: "180x180", type: "image/png" }] },
  title: { default: "GTH PRO Global | GTH Global Booking Engine, Real Estate & Tender Intelligence", template: "%s" },
  description: "GTH PRO Global operates GTH Global Booking Engine, GTH Worldwide Stays, GTH Event Concierge, Real Estate Buyer Intelligence and Tender Research. Worldwide supplier-network discovery with GTH Provider-Operated Handoffs, property enquiries and bid-readiness tools.",
  keywords: ["GTH PRO Global", "Global Technical Hub", "Etios Profession", "GTH Global Booking Engine", "millions-scale supplier accommodation network", "provider-operated live booking handoffs", "flight and hotel search", "bus and train travel", "cruise discovery", "real estate registry research", "property leads", "public tenders", "procurement intelligence", "worldwide event tickets"],
  robots: publicLaunch
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
  openGraph: {
    title: "GTH PRO Global — Four Pillars of Digital Discovery",
    description: "GTH Global Booking Engine, GTH Worldwide Stays and GTH Event Concierge connect worldwide travel supplier searches with property research, B2B leads and tender intelligence.",
    images: [{ url: "/images/global-earth.jpg", alt: "GTH PRO — Global Technical Hub" }],
    type: "website",
    siteName: "GTH PRO",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "GTH PRO Global — Four Connected Platforms",
    description: "GTH Global Booking Engine and GTH Worldwide Stays provide global travel research through GTH Provider-Operated Handoffs, with Real Estate intelligence, public tender tools and GTH Event Concierge.",
    images: ["/images/global-earth.jpg"],
  },
};

const gaId = process.env.NEXT_PUBLIC_GA_ID;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", notoSans.variable, playfairDisplayHeading.variable)}>
      {/* Travelpayouts Drive: project-specific, asynchronous AI affiliate tool. */}
      <head>
        <meta name="impact-site-verification" {...{ value: "4685b008-b330-4148-b4d5-13a7d2dd45a7" }} />
        <SiteIdentitySchema />
        <script id="gth-impact-stat" type="text/javascript" dangerouslySetInnerHTML={{ __html: `(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A8102593-82f8-43dd-baf2-89d6712f2a581.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');` }} />
        <Script id="gth-travelpayouts-drive" strategy="beforeInteractive">
          {`(function () {
            if (window.location.pathname === "/app" || window.location.pathname.startsWith("/app/")) return;
            if (document.querySelector('script[src^="https://emrldtp.com/NTA0MzQy.js"]')) return;
            var script = document.createElement("script");
            script.async = true;
            script.setAttribute("data-cmp-ab", "2");
            script.src = "https://emrldtp.com/NTA0MzQy.js?t=504342";
            document.head.appendChild(script);
          })();`}
        </Script>
      </head>
      <body
        className={`
          ${cinzel.className}
          ${geistSans.variable}
          ${geistMono.variable}
          antialiased
          bg-transparent
        `}
      >
        {gaId && <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
            strategy="afterInteractive"
          />
          <Script id="gtag-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `}
          </Script>
        </>}

        {/* ✅ GLOBAL NAVBAR (same for all pages) */}
        <Navbar />

        {/* ✅ ALL CONDITIONAL UI handled here */}
        <LayoutWrapper>
          {children}
        </LayoutWrapper>


      </body>
    </html>
  );
}