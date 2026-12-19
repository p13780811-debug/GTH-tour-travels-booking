import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/flights" },
  title: "Search & Compare Flights | GTH PRO",
  description: "Search worldwide flights, compare airlines and travel dates, and explore ticket options for your next international or domestic journey with GTH PRO.",
  keywords: ["flight fare comparison", "flight discovery", "GTH PRO travel", "airline fares"],
  openGraph: {
    title: "Worldwide Flight Search | GTH PRO",
    description: "Search worldwide flights, compare airlines and travel dates, and explore ticket options for your next international or domestic journey with GTH PRO.",
    type: "website",
  },
};

export default function FlightsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<VisualMarketplace page="flights"/></>;
}
