import type { Metadata } from "next"
import styles from "@/components/real-estate/Listing.module.css"
import { siteOrigin } from "@/lib/seo/site"

const isProduction = process.env.VERCEL_ENV === "production" &&
  process.env.GTH_PUBLIC_LAUNCH_ENABLED === "true"

export const metadata: Metadata = {
 metadataBase: new URL(siteOrigin()),
 title: {default:"MahaRERA Registry Search | GTH PRO",template:"%s"},
 description: "Look up Maharashtra project registrations by name, developer or district and check the latest information directly with MahaRERA on its official portal.",
 robots: isProduction ? { index: true, follow: true } : { index: false, follow: false, nocache: true },
 alternates: { canonical: "/real-estate/registry" },
 openGraph: {
  title: "MahaRERA Registry Search | GTH PRO",
  description: "Search Maharashtra project records and check current filings with MahaRERA.",
  url: "/real-estate/registry",
  siteName: "GTH PRO",
  type: "website",
 },
 twitter: {
  card: "summary_large_image",
  title: "MahaRERA Registry Search | GTH PRO",
  description: "Search Maharashtra project records and check current filings with MahaRERA.",
 },
}

export default function RealEstateLayout({ children }: { children: React.ReactNode }) {
 return <div className={styles.estateScope}>{children}<footer className="gth-container flex flex-wrap gap-5 border-t border-[var(--border)] py-6 text-sm">
  <a href="/terms-and-conditions#property-information">Registry limitations</a>
  <a href="/privacy-policy">Privacy policy</a>
  <a href="/contact">Report a correction</a>
 </footer></div>
}
