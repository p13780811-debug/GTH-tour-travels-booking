import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/flights" },
  title: "Search & Compare Flights | GTH PRO",
  description:
    "Search and compare worldwide flights, travel dates, airlines and ticket options.",
  keywords: ["flight fare comparison", "flight discovery", "GTH PRO travel", "airline fares"],
  openGraph: {
    title: "Worldwide Flight Search | GTH PRO",
    description: "Compare flight search results and choose your next journey.",
    type: "website",
  },
};

export default function FlightsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
