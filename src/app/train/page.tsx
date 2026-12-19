import {journeyGalleryPhotoPaths} from "@/lib/travel/journey-gallery-data";
import {TransportPromos,TransportSights} from "@/components/travel/TransportDiscovery";
import {RailDiscovery} from "./RailDiscovery";
import styles from "@/components/travel/TransportDiscovery.module.css";
import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {resolveBanners} from "@/lib/partners/resolve-banners";
import JourneyGallery from "@/components/travel/JourneyGallery";
import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  alternates: { canonical: "/train" },
  title: "Global Train & Rail Journey Planning | GTH PRO",
  description: "Explore worldwide rail journeys with GTH PRO. Check supported routes and live ticket availability through the connected booking experience.",
};

export default function TrainPage() {
  const bannerMedia=createMediaResolverSession();
  const reservedPhotos=[
    ...journeyGalleryPhotoPaths("train"),
    ...resolveBanners("train",bannerMedia).map(({photo})=>photo.url),
  ];
  return <>
    <div className={styles.stage}><FlagshipTransportPage mode="train" railOnly/></div>
    <TransportPromos mode="train" exclude={reservedPhotos}/>
    <RailDiscovery reservedPhotos={reservedPhotos}/>
    <JourneyGallery mode="train"/>
    <TransportSights exclude={reservedPhotos} mode="train"/>
    <PartnerSpotlight placement="train" mediaSession={bannerMedia}/>
  </>;
}
