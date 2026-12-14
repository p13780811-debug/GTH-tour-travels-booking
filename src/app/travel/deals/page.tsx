import GlobalCategoryNavigation from "@/components/GlobalCategoryNavigation";
import type {Metadata} from "next";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import MarketplaceDeals from "@/components/mobile/MarketplaceDeals";
import DealsDiscovery from "@/components/travel/DealsDiscovery";
import {activeApprovedKlookPromos} from "@/lib/travel/approved-klook-promos";
export const metadata:Metadata={
 title:"Travel Deals & Offers | GTH PRO",
 description:"Explore global travel experiences and current travel offers. Confirm offer terms before booking.",
 alternates:{canonical:"/travel/deals"}
};
export default function TravelDealsPage(){
 return <main>
  <GlobalCategoryNavigation/><TravelSectionNav/><div id="partner-offers"><MarketplaceDeals wall/></div><DealsDiscovery promos={activeApprovedKlookPromos()}/></main>;
}
