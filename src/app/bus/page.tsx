import {journeyGalleryPhotoPaths} from "@/lib/travel/journey-gallery-data";
import styles from "@/components/travel/TransportDiscovery.module.css";
import {TransportPromos,TransportSights} from "@/components/travel/TransportDiscovery";
import JourneyGallery from "@/components/travel/JourneyGallery";
import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  alternates: { canonical: "/bus" },
  title: "Worldwide Bus Journey Search | GTH PRO",
  description: "Plan bus journeys with GTH PRO and continue to the connected booking platform to check supported routes and current availability.",
};

export default function BusPage() {
  const reservedPhotos=journeyGalleryPhotoPaths("bus");
  return <>
    <div className={styles.stage}><FlagshipTransportPage mode="bus"/></div>
    <TransportPromos mode="bus" exclude={reservedPhotos}/>
    <JourneyGallery mode="bus"/>
    <TransportSights exclude={reservedPhotos} mode="bus"/>
  </>;
}
