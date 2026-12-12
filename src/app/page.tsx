import type { Metadata } from "next";
import FlagshipHome from "@/components/home/FlagshipHome";

export const metadata: Metadata = {
  title: "GTH PRO Global | Travel, Real Estate, Tenders & Worldwide Tickets",
  description: "Explore worldwide travel, hotels, flights and event tickets with GTH PRO, alongside property research and public tender opportunities in one place.", openGraph: { title: "GTH PRO Global | Travel, Real Estate, Tenders & Worldwide Tickets", description: "Explore worldwide travel, hotels, flights and event tickets with GTH PRO, alongside property research and public tender opportunities in one place." },
  alternates: { canonical: "/" },
};

export default function Home() {
  return <FlagshipHome />;
}
