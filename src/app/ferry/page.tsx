import JourneyGallery from "@/components/travel/JourneyGallery";
import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  alternates: { canonical: "/ferry" },
  title: "Worldwide Ferry and Sea Routes | GTH PRO",
  description: "Search supported ferries, speedboats and island connections worldwide from GTH PRO. Check current operator availability and book through the connected travel provider.",
};

export default function FerryPage() {
  return <>
    <FlagshipTransportPage mode="ferry"/>
    <JourneyGallery mode="ferry"/>
  </>;
}
