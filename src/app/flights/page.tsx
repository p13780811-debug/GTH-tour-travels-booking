import {redirect} from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import FlightSupplierTabs from "@/components/flights/FlightSupplierTabs";
import AviasalesWhiteLabel from "@/components/flights/AviasalesWhiteLabel";
import PopularDestinations from "@/components/flights/PopularDestinations";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {flightDestinations} from "@/data/flight/destinations";
import {readFlightWorkspace,flightContextFromWhiteLabel,tripContextFromWhiteLabel,type FlightWorkspaceQuery} from "@/lib/flights/partner-comparison";

type Props={searchParams:Promise<FlightWorkspaceQuery>};
export default async function FlightsPage({searchParams}:Props){
 const query=await searchParams;
 const view=readFlightWorkspace(query);
 const isResultsView = typeof query.flightSearch === "string" && /^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);
 if(view.redirectHref)redirect(view.redirectHref);
 const destinationCity=typeof query.destinationCity==="string"&&/^[\p{L}\p{M}\p{N} .'-]{2,80}$/u.test(query.destinationCity.trim())?query.destinationCity.trim():"";
 const session=createMediaResolverSession([MODULE_HEROES.flights.image]);
 const popularMedia=!isResultsView?Object.fromEntries(flightDestinations.map(item=>[item.destination,session.claimExisting("flight:city:"+item.destination,[item.image])])):{};
 return <main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]" data-gth-flight-page="true">
  {!isResultsView&&<section className="relative isolate overflow-hidden border-b border-[var(--border)] bg-[var(--card)]" data-travel-hero="true">
   <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] overflow-hidden opacity-45 [mask-image:linear-gradient(to_right,transparent,black_18%)] sm:block"><Image src={MODULE_HEROES.flights.image} alt="" fill priority unoptimized sizes="(max-width: 1024px) 35vw, 580px" className="object-cover object-center"/></div>
   <div className="relative mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 sm:py-12">
    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">GTH PRO · Flights</p>
    <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Find your next flight</h1>
    <p className="mt-2 max-w-xl text-sm text-[var(--text-soft)]">Search airlines, compare flight options and choose the journey that suits you.</p>
   </div>
  </section>}
  {!isResultsView&&<TravelSectionNav />}
  <div className="mx-auto w-full max-w-7xl min-w-0 px-3 pb-12 pt-4 sm:px-6">
   {isResultsView&&<h1 className="mb-3 text-2xl font-semibold">Flight results</h1>}
   <FlightSupplierTabs surface="web" trip={view.trip} context={flightContextFromWhiteLabel(query.flightSearch)??view.context} exactTripContext={tripContextFromWhiteLabel(query.flightSearch)} currentFlightSearch={query.flightSearch}/>
   {destinationCity&&!isResultsView&&<p className="mt-3 text-sm text-[var(--text-soft)]">Destination: {destinationCity}. Choose the exact arrival airport in the search form.</p>}
   {view.showForm?<FlightPartnerComparison query={query} surface="web" />:<AviasalesWhiteLabel isResultsView={isResultsView} />}
   {!isResultsView&&!view.trip&&<PopularDestinations destinations={flightDestinations} origin={view.context.origin||"CCU"} mediaUrls={popularMedia}/>}
   {view.prefill&&<p className="mt-4 text-sm"><Link href="/flights#flight-search" className="underline">Open full flight search</Link> for advanced passenger and cabin options.</p>}
   <p className="mt-5 text-xs leading-6 text-[var(--text-soft)]">Final fares, baggage, availability and ticket issuance are confirmed by the booking provider. <Link href="/affiliate-disclosure" className="underline">Booking disclosure</Link>.</p>
  </div>
 </main>;
}
