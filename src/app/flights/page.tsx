import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {flightServiceCategories} from "@/lib/flights/service-categories";
import {ModuleHomeHero,ModuleSearchLink} from "@/components/mobile/LuxuryMarketplace";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Compass, PlaneTakeoff } from "lucide-react";
import {tripDirectHref} from "@/lib/travel/trip-direct-affiliate";
import AviasalesWhiteLabel from "@/components/flights/AviasalesWhiteLabel";
import GTHTransportSearchWidget from "@/components/travel/GTHTransportSearchWidget";
import FlightJourneyServices from "@/components/flights/FlightJourneyServices";
import PopularDestinations from "@/components/flights/PopularDestinations";
import NuiteeFlightHandoff from "@/components/travel/NuiteeFlightHandoff";
import ShareFeedbackActions from "@/components/engagement/ShareFeedbackActions";
import ShareTripPlanButton from "@/components/engagement/ShareTripPlanButton";
import LocalWatchButton from "@/components/engagement/LocalWatchButton";
import { flightDestinations } from "@/data/flight/destinations";

type Props = { searchParams: Promise<{ origin?: string; destination?: string; destinationCity?: string; flightSearch?: string; engine?: string; compare?: string; departDate?: string; returnDate?: string; people?: string; currency?: string }> };

export default async function FlightsPage({ searchParams }: Props) {
  const query = await searchParams;
  const origin = /^[A-Z]{3}$/.test(query.origin || "") ? query.origin! : "CCU";
  const destination = /^[A-Z]{3}$/.test(query.destination || "") ? query.destination! : "";
  const city = typeof query.destinationCity === "string" && /^[\p{L}\p{M}\p{N} .'-]{2,80}$/u.test(query.destinationCity.trim()) ? query.destinationCity.trim() : "";
  const isResultsView = typeof query.flightSearch === "string" && /^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);

  const useAlternative = isResultsView || query.engine === "alternative";
  const searchAnchor = useAlternative ? "#flight-search" : "#journey-search";
  // Responsive hero variants are one logical visual; reserve it once for both.
  const mediaSession=createMediaResolverSession([MODULE_HEROES.flights.image]);
  const popularMedia=Object.fromEntries(flightDestinations.map(item=>[item.destination,mediaSession.claimExisting("flight:city:"+item.destination,[item.image])]));
  const serviceMedia=Object.fromEntries(flightServiceCategories.map(item=>[item.group,mediaSession.claimExisting("flight:service:"+item.group,[item.image])]));

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]" data-gth-flight-page="true">
      {!isResultsView&&<div className="sm:hidden"><ModuleHomeHero module="Flights" title="The world is within reach." subtitle="Find a flight for your next journey." image={MODULE_HEROES.flights.image}><ModuleSearchLink href={searchAnchor} label="Search flights" description="Compare routes and dates."/></ModuleHomeHero></div>}
      <section className={"relative isolate overflow-hidden border-b border-[var(--border)] bg-[var(--card)]" + (isResultsView ? " hidden sm:block" : "")} data-travel-hero="true">
        <div aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] overflow-hidden opacity-45 [mask-image:linear-gradient(to_right,transparent,black_18%)] sm:block">
          <Image src={MODULE_HEROES.flights.image} alt="" fill priority unoptimized
            sizes="(max-width: 1024px) 35vw, 580px" className="object-cover object-center" />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-2 sm:px-6 sm:py-12 lg:py-14">
          <div className="max-w-2xl">
            <p className="hidden sm:block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--gold)]">
              GTH PRO · Worldwide travel
            </p>
            <h1 className="mt-1 sm:mt-3 text-[var(--text)]">Find your next flight</h1>
            <p className="hidden sm:block mt-3 max-w-xl text-sm leading-7 text-[var(--text-soft)]">
              GTH Global Booking Engine · Worldwide flights, transfers, car rentals and travel essentials
              in one connected GTH PRO journey.
            </p>
            <div className="hidden sm:flex mt-5 flex-wrap items-center gap-3 text-xs text-[var(--text-soft)]">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-[var(--gold)]" /> International destinations</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-[var(--gold)]" /> Provider-operated checkout</span>
            </div>
          </div>
          <Link href={searchAnchor} className="gth-btn-gold mt-6 hidden sm:inline-flex items-center gap-2">Search flights <ArrowUpRight size={14}/></Link>

        </div>
      </section>
      <TravelSectionNav />
      {city&&<div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6"><ShareTripPlanButton title={"Flight trip to "+city} city={city} airportCode={destination} path="/flights"/></div>}

      <div className="mx-auto w-full max-w-7xl pb-16 pt-2 sm:pt-9">
        {(city || (destination && origin !== destination)) && (
          <div className="mx-4 mb-5 flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm shadow-sm">
            <PlaneTakeoff size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
            <p>
              {city ? <>Flight search destination: <strong>{city}{destination ? " ("+destination+")" : ""}</strong>.</>
                    : <>Route inspiration: <strong>{origin} → {destination}</strong>.</>}
              {" "}Choose your departure airport, destination airport and travel dates in the supplier search form
              to see provider offers. Destination context is not a confirmed fare or prefilled booking.
            </p>
          </div>
        )}
        <div className="mx-4 mb-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 sm:mx-6">
          <p className="text-xs leading-5 text-[var(--text-soft)]">Share this GTH PRO flight research route. Supplier-operated prices, itineraries and results are not copied or represented as a verified deal.</p>
          <ShareFeedbackActions title={destination?("Flight research "+origin+" to "+destination):"Flight search"} path={"/flights"+(destination?"?"+new URLSearchParams({origin,destination}).toString():"")}/>
          {destination&&<LocalWatchButton kind="flight" id={origin+"-"+destination} title={"Flight route "+origin+" to "+destination} path={"/flights?"+new URLSearchParams({origin,destination}).toString()}/>}
        </div>
        {!useAlternative && <section aria-label="Primary flight route search" className="scroll-mt-24 px-4 sm:px-6">
          <GTHTransportSearchWidget mode="flight" flightOnly />
          <p className="mb-5 text-sm leading-6 text-[var(--text-soft)]">
            If the first booking network has no matching flight, choose the alternative search.
            The supplier confirms schedules, date support, tickets and final prices.
          </p>
          <Link href="/flights?engine=alternative#flight-search" className="gth-btn inline-flex min-h-11 items-center gap-2">Compare another flight option <ArrowUpRight size={14}/></Link>
        </section>}
        {useAlternative && <section aria-label="Alternative flight search" id="flight-alternatives">
          <div className="px-4 sm:px-6"><Link href="/flights#journey-search" className="gth-btn inline-flex min-h-11 items-center">Return to primary flight search</Link></div>
          <AviasalesWhiteLabel isResultsView={isResultsView} /><div className="mx-auto max-w-7xl px-4 py-3 sm:px-6"><a href={tripDirectHref("flights")??"/flights"} rel="sponsored noopener noreferrer" className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">Search another flight network</a><p className="mt-2 text-xs text-[var(--text-soft)]">Enter your itinerary on the booking site to check current options.</p></div>
        </section>}
        <div className="px-4 sm:px-6"><FlightPartnerComparison query={query} surface="web" /></div>
        <div className="px-4 sm:px-6">
          <NuiteeFlightHandoff />
          <FlightJourneyServices mediaUrls={serviceMedia} />
          <PopularDestinations destinations={flightDestinations} origin={origin} mediaUrls={popularMedia} />

          <section className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-5 py-4 shadow-sm">
            <h2 className="flex items-center gap-2"><Compass size={18} aria-hidden="true" /> About flight bookings</h2>
            <p className="mt-2 text-xs leading-6 text-[var(--text-soft)]">
              GTH Flight Search connects to an independently operated flight search provider. The GTH PRO historical fare
              API is not displayed as live bookable inventory. Final availability, fares, baggage,
              payment and support are determined by the chosen provider.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
