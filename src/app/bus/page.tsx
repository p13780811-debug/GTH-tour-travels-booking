import JourneyGallery from "@/components/travel/JourneyGallery";
import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  alternates: { canonical: "/bus" },
  title: "Worldwide Bus Journey Search | GTH PRO",
  description: "Plan bus journeys with GTH PRO and continue to the connected booking platform to check supported routes and current availability.",
};

export default function BusPage() {
  return <>
    <FlagshipTransportPage mode="bus"/>
    <JourneyGallery mode="bus"/>
  </>;
}
