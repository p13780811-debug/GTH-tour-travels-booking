import styles from "@/components/travel/TransportDiscovery.module.css";
import {TransportPromos,TransportSights} from "@/components/travel/TransportDiscovery";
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
    <div className={styles.stage}><FlagshipTransportPage mode="ferry"/></div>
    <TransportPromos mode="ferry" exclude={["/images/cities/phuket.jpg","/images/cities/hong-kong.jpg","/images/cities/kochi.jpg"]}/>
    <JourneyGallery mode="ferry"/>
    <TransportSights exclude={["/images/cities/athens.jpg"]}/>
  </>;
}
