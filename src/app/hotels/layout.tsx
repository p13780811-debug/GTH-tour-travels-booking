import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/hotels" },
  title: "Explore Hotels & Stays | GTH PRO Travel",
  description: "Discover hotels and stays around the world, explore destinations and compare room options for your travel dates before choosing your next stay.",
  openGraph: {
    title: "GTH PRO Hotels",
    description: "Discover hotels and stays around the world, explore destinations and compare room options for your travel dates before choosing your next stay.",
    type: "website",
  },
};

export default function HotelTravelLayout({ children, spotlight }: { children: React.ReactNode; spotlight: React.ReactNode }) {
  return <>{children}<VisualMarketplace page="hotels"/>{spotlight}</>;
}
