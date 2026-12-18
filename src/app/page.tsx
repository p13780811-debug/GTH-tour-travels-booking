import type { Metadata } from "next";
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
    images: ["/images/global-earth.jpg"],
  },
  alternates: { canonical: "/" },
};

export default function Home() {
  return <FlagshipHome />;
}
