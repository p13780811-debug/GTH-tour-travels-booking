import ContextualPromoBannerStrip from "@/components/partners/ContextualPromoBannerStrip";
import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
import {resolveBanners} from "@/lib/partners/resolve-banners";
import {flightDestinations} from "@/data/flight/destinations";
import {flightMedia} from "@/components/flights/FlightMedia";
import DestinationVisualModules from "@/components/travel/DestinationVisualModules";
import {Suspense as VisualSuspense} from "react";
import {redirect} from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import ShareFeedbackActions from "@/components/engagement/ShareFeedbackActions";
import ShareTripPlanButton from "@/components/engagement/ShareTripPlanButton";
import LocalWatchButton from "@/components/engagement/LocalWatchButton";
import FlightStickySearch from "@/components/flights/FlightStickySearch";
import FlightArrivalMarketplace from "@/components/flights/FlightArrivalMarketplace";
import {resolveWorldwideAirport} from "@/lib/flights/worldwide-airports.server";
import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import FlightSupplierTabs from "@/components/flights/FlightSupplierTabs";
import AviasalesWhiteLabel from "@/components/flights/AviasalesWhiteLabel";
import {KiwiFlightResults} from "@/components/travel/TransportClientSurfaces";
import PopularDestinations from "@/components/flights/PopularDestinations";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";
import {readFlightWorkspace,flightContextFromWhiteLabel,tripContextFromWhiteLabel,type FlightWorkspaceQuery} from "@/lib/flights/partner-comparison";

type Props={searchParams:Promise<FlightWorkspaceQuery>};
export default async function FlightsPage({searchParams}:Props){
 const query=await searchParams;
 const view=readFlightWorkspace(query);
 const isResultsView = typeof query.flightSearch === "string" && /^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);
 if(view.redirectHref)redirect(view.redirectHref);
 const isKiwiView=!isResultsView&&!view.showForm&&query.engine==="kiwi";
 const decodedArrival=flightContextFromWhiteLabel(query.flightSearch);
 const arrivalContext=isResultsView?decodedArrival:(view.valid||view.shortcut?view.context:null);

 const arrivalAirport=await resolveWorldwideAirport(arrivalContext?.destination).catch(()=>null);
 const originAirport=await resolveWorldwideAirport(arrivalContext?.origin).catch(()=>null);
 const stickyContext=arrivalAirport&&originAirport?arrivalContext:null;
 const hasArrival=Boolean(stickyContext);
 const media=flightMedia(MODULE_HEROES.flights.image,arrivalAirport);
 const offerBanners=resolveBanners("flights",media.session);
 // Primary arrival, offer and popular-destination imagery own their originals before discovery renders.
 const reservedPhotos=[...media.session.usedUrls(),...flightDestinations.map(({image})=>image)];
 const destinationCity=typeof query.destinationCity==="string"&&/^[\p{L}\p{M}\p{N} .'-]{2,80}$/u.test(query.destinationCity.trim())?query.destinationCity.trim():"";
 const selectedRoute=flightContextFromWhiteLabel(query.flightSearch)??view.context;
 const {origin,destination}=selectedRoute;
 const validRoute=Boolean(origin&&destination&&origin!==destination);
 const routePath="/flights"+(validRoute?"?"+new URLSearchParams({origin,destination}).toString():destinationCity?"?"+new URLSearchParams({destinationCity}).toString():"");
 return <><main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]" data-gth-flight-page="true">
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
   {(isResultsView||stickyContext)&&<FlightStickySearch thumbnail={media.thumbnail} context={stickyContext} path="/flights" hasArrival={hasArrival} originName={originAirport?.city||originAirport?.name} destinationName={arrivalAirport?.city||arrivalAirport?.name}/>}
   <FlightSupplierTabs surface="web" trip={view.trip} context={flightContextFromWhiteLabel(query.flightSearch)??view.context} exactTripContext={tripContextFromWhiteLabel(query.flightSearch)} currentFlightSearch={query.flightSearch}/>
   {destinationCity&&!isResultsView&&<p className="mt-3 text-sm text-[var(--text-soft)]">Destination: {destinationCity}. Choose the exact arrival airport in the search form.</p>}
   {!isResultsView&&!view.showForm&&!isKiwiView&&<a href="/flights?engine=kiwi#additional-flight-search" className="gth-btn mt-3 inline-flex items-center">Explore more flight options</a>}
   {isKiwiView?<KiwiFlightResults returnPath="/flights"/>:view.showForm?<FlightPartnerComparison query={query} surface="web" />:<AviasalesWhiteLabel isResultsView={isResultsView} />}
   <FlightArrivalMarketplace context={arrivalContext} banners={media.banners} surface="web">
    {hasArrival&&arrivalAirport?.city&&<VisualSuspense fallback={null}><DestinationVisualModules flight art={media.art} city={arrivalAirport.city} countryCode={arrivalAirport.countryCode}/></VisualSuspense>}
   </FlightArrivalMarketplace>
   <ContextualPromoBannerStrip placement="flights" cards={offerBanners}/>
   <PopularDestinations session={media.session} surface="web" origin={originAirport?.code||view.context.origin} exclude={arrivalAirport?.code}/>
   {view.prefill&&<p className="mt-4 text-sm"><Link href="/flights#flight-search" className="underline">Open full flight search</Link> for advanced passenger and cabin options.</p>}
   <details className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
    <summary className="cursor-pointer text-sm font-semibold">Share or save your flight research</summary>
    <ShareFeedbackActions title={validRoute?"Flight research "+origin+" to "+destination:"Flight search"} path={routePath}/>
    {validRoute&&<LocalWatchButton kind="flight" id={origin+"-"+destination} title={"Flight route "+origin+" to "+destination} path={routePath}/>}
    {destinationCity&&<ShareTripPlanButton title={"Flight trip to "+destinationCity} city={destinationCity} airportCode={destination} path="/flights"/>}
   </details>
   <p className="mt-5 text-xs leading-6 text-[var(--text-soft)]">Partner bookings may earn us a commission. <Link href="/terms-and-conditions" className="underline">Booking terms</Link>.</p>
  </div>
 </main><VisualMarketplace page="flights" reservedPhotos={reservedPhotos}/></>;
}
