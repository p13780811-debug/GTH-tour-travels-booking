import {redirect} from "next/navigation";
import type {Metadata} from "next";
import Link from "next/link";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";
import {ModuleHomeHero} from "@/components/mobile/LuxuryMarketplace";
import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import FlightSupplierTabs from "@/components/flights/FlightSupplierTabs";
import AviasalesWhiteLabel from "@/components/flights/AviasalesWhiteLabel";
import {readFlightWorkspace,flightContextFromWhiteLabel,tripContextFromWhiteLabel,type FlightWorkspaceQuery} from "@/lib/flights/partner-comparison";
export const metadata:Metadata={title:"Flights | GTH PRO App"};
export default async function AppFlights({searchParams}:{searchParams:Promise<FlightWorkspaceQuery>}){
 const query=await searchParams;
 const view=readFlightWorkspace(query,undefined,"app");
 const isResultsView=typeof query.flightSearch==="string"&&/^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);
 if(view.redirectHref)redirect(view.redirectHref);
 return <main className="min-h-dvh min-w-0 bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  {!isResultsView&&<ModuleHomeHero compact module="Flights" title="Flights" subtitle="Find and compare flights for your next journey." image={MODULE_HEROES.flights.image}><h1 className="sr-only">Flights</h1></ModuleHomeHero>}
  <div className="mx-auto w-full max-w-7xl min-w-0 px-3 pt-4 sm:px-6">
   {isResultsView&&<h1 className="mb-3 text-xl font-semibold">Flight results</h1>}
   <FlightSupplierTabs surface="app" trip={view.trip} context={flightContextFromWhiteLabel(query.flightSearch)??view.context} exactTripContext={tripContextFromWhiteLabel(query.flightSearch)} currentFlightSearch={query.flightSearch}/>
   {view.showForm?<FlightPartnerComparison query={query} surface="app" />:<AviasalesWhiteLabel isResultsView={isResultsView} resultsPath="/app/flights"/>}
   {view.prefill&&<p className="mt-4 text-sm"><Link href="/app/flights#flight-search" className="underline">Open full flight search</Link> for advanced passenger and cabin options.</p>}
   <p className="mt-5 text-xs text-[var(--text-soft)]">Check final fares and baggage rules with the booking provider. <Link href="/affiliate-disclosure" className="underline">Booking disclosure</Link>.</p>
  </div>
 </main>;
}
