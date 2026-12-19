import type { Metadata } from "next";
import { LEGACY_EDITORIAL } from "@/lib/media/mediaRegistry";
import FlagshipHome from "@/components/home/FlagshipHome";
import { GTH_BRAND_KEYWORDS } from "@/lib/seo/brand-copy";

export const metadata: Metadata = {
  title: "GTH PRO Global | Travel, Real Estate, Tenders & Worldwide Tickets",
  description: "Plan your next trip with flights, stays, tours and transport. Explore property research, public tender opportunities and events with GTH PRO Global.",
  keywords: GTH_BRAND_KEYWORDS,
  openGraph: {
    title: "GTH PRO Global | Travel, Real Estate, Tenders & Worldwide Tickets",
    description: "Plan your next trip with flights, stays, tours and transport. Explore property research, public tender opportunities and events with GTH PRO Global.",
  },
  twitter: {
    card: "summary_large_image",
    title: "GTH PRO Global | Travel, Real Estate, Tenders & Worldwide Tickets",
    description: "Plan your next trip with flights, stays, tours and transport. Explore property research, public tender opportunities and events with GTH PRO Global.",
    images: [LEGACY_EDITORIAL.earthPoster],
  },
  alternates: { canonical: "/" },
};

export default function Home() {
  return <FlagshipHome />;
}
