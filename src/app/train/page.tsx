import {TransportPromos,TransportSights} from "@/components/travel/TransportDiscovery";
import {RailDiscovery} from "./RailDiscovery";
import styles from "@/components/travel/TransportDiscovery.module.css";
import JourneyGallery from "@/components/travel/JourneyGallery";
import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  alternates: { canonical: "/train" },
  title: "Global Train & Rail Journey Planning | GTH PRO",
  description: "Explore worldwide rail journeys with GTH PRO. Check supported routes and live ticket availability through the connected booking experience.",
};

export default function TrainPage() {
  return <>
    <div className={styles.stage}><FlagshipTransportPage mode="train" railOnly/></div>
    <TransportPromos mode="train"/>
    <RailDiscovery/>
    <JourneyGallery mode="train"/>
    <TransportSights exclude={["/images/cities/agra.jpg"]}/>
  </>;
}
