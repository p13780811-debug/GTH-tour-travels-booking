import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";
import {ModuleHomeHero} from "@/components/mobile/LuxuryMarketplace";
import type {Metadata} from "next";
import Link from "next/link";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import {tripDirectHref} from "@/lib/travel/trip-direct-affiliate";
import AviasalesWhiteLabel from "@/components/flights/AviasalesWhiteLabel";
import GTHTransportSearchWidget from "@/components/travel/GTHTransportSearchWidget";
import FlightJourneyServices from "@/components/flights/FlightJourneyServices";
import FlightServiceShortcuts from "@/components/flights/FlightServiceShortcuts";
export const metadata:Metadata={title:"Flights | GTH PRO App"};
export default async function AppFlights({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=await searchParams;
 const isResultsView=typeof query.flightSearch==="string"&&/^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);
 const useAlternative=isResultsView||query.engine==="alternative";
 return <main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  <ModuleHomeHero compact module="Flights" title="Flights" subtitle="Compare routes and travel dates through existing booking services." image={MODULE_HEROES.flights.image} links={[["Stays","/app/hotels"],["Packages","/app/packages"],["Destinations","/app/destinations"]]}>
   <h1 className="sr-only">Flights</h1>
   {!useAlternative && <div><GTHTransportSearchWidget mode="flight" flightOnly /><Link href="/app/flights?engine=alternative#flight-search" className="gth-btn inline-flex min-h-11 items-center">Compare another flight option</Link></div>}

  </ModuleHomeHero>
  <div className="mx-auto w-full max-w-7xl pt-3">
   <FlightServiceShortcuts/>
   {useAlternative && <><div className="px-4 sm:px-6"><Link href="/app/flights#journey-search" className="gth-btn inline-flex min-h-11 items-center">Return to primary flight search</Link></div><AviasalesWhiteLabel isResultsView={isResultsView} resultsPath="/app/flights"/><div className="mx-auto max-w-7xl px-4 py-3 sm:px-6"><a href={tripDirectHref("flights")??"/flights"} rel="sponsored noopener noreferrer" className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">Search another flight network</a><p className="mt-2 text-xs text-[var(--text-soft)]">Enter your itinerary on the booking site to check current options.</p></div></>}
   <div className="px-4 sm:px-6"><FlightPartnerComparison query={query} surface="app" /></div>
   <div className="px-4 sm:px-6"><FlightJourneyServices/></div>
  </div>
 </main>;
}
