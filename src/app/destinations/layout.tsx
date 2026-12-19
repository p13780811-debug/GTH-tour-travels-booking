import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import {destinationMarketplaceMedia} from "@/components/marketplace/catalog";
import type {ReactNode} from "react";

/** Preserve each page's existing metadata and content, while enabling cross-category discovery. */
export default function TravelCategoryLayout({children}:{children:ReactNode}){
 return <>{children}<PartnerSpotlight placement="destinations" mediaSession={destinationMarketplaceMedia().spotlightSession}/></>;
}
