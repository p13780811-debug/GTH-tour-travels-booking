import {flightMedia} from "@/components/flights/FlightMedia";
import DestinationVisualModules from "@/components/travel/DestinationVisualModules";
import {Suspense as VisualSuspense} from "react";
import {redirect} from "next/navigation";
import type {Metadata} from "next";
import Link from "next/link";
import PopularDestinations from "@/components/flights/PopularDestinations";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";
import {ModuleHomeHero} from "@/components/mobile/LuxuryMarketplace";
import FlightStickySearch from "@/components/flights/FlightStickySearch";
import FlightArrivalMarketplace from "@/components/flights/FlightArrivalMarketplace";
import {resolveWorldwideAirport} from "@/lib/flights/worldwide-airports.server";
import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import FlightSupplierTabs from "@/components/flights/FlightSupplierTabs";
import AviasalesWhiteLabel from "@/components/flights/AviasalesWhiteLabel";
import {KiwiFlightResults} from "@/components/travel/TransportClientSurfaces";
import {readFlightWorkspace,flightContextFromWhiteLabel,tripContextFromWhiteLabel,type FlightWorkspaceQuery} from "@/lib/flights/partner-comparison";
export const metadata:Metadata={title:"Flights | GTH PRO App"};
export default async function AppFlights({searchParams}:{searchParams:Promise<FlightWorkspaceQuery>}){
 const query=await searchParams;
 const view=readFlightWorkspace(query,undefined,"app");
 const isResultsView=typeof query.flightSearch==="string"&&/^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);
 if(view.redirectHref)redirect(view.redirectHref);
 const isKiwiView=!isResultsView&&!view.showForm&&query.engine==="kiwi";
 const decodedArrival=flightContextFromWhiteLabel(query.flightSearch);
 const arrivalContext=isResultsView?decodedArrival:(view.valid||view.shortcut?view.context:null);

 const arrivalAirport=await resolveWorldwideAirport(arrivalContext?.destination).catch(()=>null);
 const originAirport=await resolveWorldwideAirport(arrivalContext?.origin).catch(()=>null);
 const stickyContext=arrivalAirport&&originAirport?arrivalContext:null;
 const hasArrival=Boolean(stickyContext);
 const media=flightMedia(MODULE_HEROES.flights.image,arrivalAirport);
 return <main className="min-h-dvh min-w-0 bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  {!isResultsView&&<ModuleHomeHero compact module="Flights" title="Flights" subtitle="Find and compare flights for your next journey." image={MODULE_HEROES.flights.image}><h1 className="sr-only">Flights</h1></ModuleHomeHero>}
  <div className="mx-auto w-full max-w-7xl min-w-0 px-3 pt-4 sm:px-6">
   {isResultsView&&<h1 className="mb-3 text-xl font-semibold">Flight results</h1>}
   {(isResultsView||stickyContext)&&<FlightStickySearch thumbnail={media.thumbnail} context={stickyContext} path="/app/flights" hasArrival={hasArrival} originName={originAirport?.city||originAirport?.name} destinationName={arrivalAirport?.city||arrivalAirport?.name}/>}
   <FlightSupplierTabs surface="app" trip={view.trip} context={flightContextFromWhiteLabel(query.flightSearch)??view.context} exactTripContext={tripContextFromWhiteLabel(query.flightSearch)} currentFlightSearch={query.flightSearch}/>
   {!isResultsView&&!view.showForm&&!isKiwiView&&<a href="/app/flights?engine=kiwi#additional-flight-search" className="gth-btn mt-3 inline-flex items-center">Explore more flight options</a>}
   {isKiwiView?<KiwiFlightResults returnPath="/app/flights"/>:view.showForm?<FlightPartnerComparison query={query} surface="app" />:<AviasalesWhiteLabel isResultsView={isResultsView} resultsPath="/app/flights"/>}
   <FlightArrivalMarketplace context={arrivalContext} banners={media.banners} surface="app">
    {hasArrival&&arrivalAirport?.city&&<VisualSuspense fallback={null}><DestinationVisualModules flight art={media.art} city={arrivalAirport.city} countryCode={arrivalAirport.countryCode}/></VisualSuspense>}
   </FlightArrivalMarketplace>
   <PopularDestinations session={media.session} surface="app" origin={originAirport?.code||view.context.origin} exclude={arrivalAirport?.code}/>
   {view.prefill&&<p className="mt-4 text-sm"><Link href="/app/flights#flight-search" className="underline">Open full flight search</Link> for advanced passenger and cabin options.</p>}
   <p className="mt-5 text-xs text-[var(--text-soft)]">Partner bookings may earn us a commission. <Link href="/terms-and-conditions" className="underline">Booking terms</Link>.</p>
  </div>
 </main>;
}
