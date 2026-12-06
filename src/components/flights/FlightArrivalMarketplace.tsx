import Link from "next/link";
import {ArrowUpRight,CarFront,Compass,MapPin,Plane,ShieldCheck,Luggage,Wifi} from "lucide-react";
import {airportIndex,airportCountryNames} from "@/lib/travel/nuiteeAirportIndex";
import {airportByCode} from "@/lib/travel/nuiteeAirportDirectory";
import {partnerSearchHref} from "@/lib/travel/partner-search";
import {resolveLinkPreferences} from "@/lib/router/deepLinkFactory";
import {exactArrivalAirport,nearbyArrivalAirports} from "@/lib/flights/arrival-marketplace";
import type {FlightComparison,ComparisonSurface} from "@/lib/flights/partner-comparison";
import FlightAirportHotels from "./FlightAirportHotels";
const action="gth-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
const external="gth-btn-gold inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
export default function FlightArrivalMarketplace({context,surface}:{context:FlightComparison|null;surface:ComparisonSurface}){
 const airport=context?exactArrivalAirport(context.destination,airportIndex):null;
 const other=airport?nearbyArrivalAirports(airport,airportIndex):[];
 const destination=airport?airport.city+" "+airport.code+" "+(airportCountryNames[airport.countryCode]??airport.countryCode):"";
 const transfer=airport?partnerSearchHref("transfers",destination):null;
 const cars=airport?partnerSearchHref("cars",destination):null;
 const tours=airport?"/tours?"+new URLSearchParams({city:airport.city,country:airport.countryCode}):"/tours";
 const prefs=resolveLinkPreferences({selected:{currency:context?.currency||undefined},destinationCountry:airport?.countryCode});
 return <section id="flight-arrival-marketplace" aria-labelledby="flight-arrival-title" className="mt-8 min-w-0 scroll-mt-36 space-y-4 sm:mt-10">
  <header><p className="text-xs font-bold uppercase tracking-widest text-[var(--gold)]">Complete your journey</p>
   <h2 id="flight-arrival-title" className="mt-1 text-xl font-bold sm:text-2xl">{airport?"Plan your arrival in "+airport.city:"Flight support and onward travel"}</h2>
   {airport?<p className="mt-2 text-sm text-[var(--text-soft)]"><MapPin size={15} className="inline" aria-hidden="true"/> {airport.name} ({airport.code}) · {airportCountryNames[airport.countryCode]??airport.countryCode}. Confirm the actual airport and local arrival date on your selected ticket.</p>:<p className="mt-2 text-sm text-[var(--text-soft)]">Select a supported exact arrival airport to see destination-specific hotel and ground transport options.</p>}
  </header>
  {airport&&context&&<FlightAirportHotels key={airport.code+":"+context.departDate+":"+context.returnDate+":"+context.people+":"+context.currency} airport={airport} departure={context.departDate} returnDate={context.returnDate} people={context.people} currency={prefs.currency} surface={surface}/>}
  {airport&&<div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <CarFront size={24} className="text-[var(--gold)]" aria-hidden="true"/><h3 className="font-bold">Airport pickup &amp; transfers</h3>
    <p className="text-sm text-[var(--text-soft)]">Compare pickup and onward journeys from {airport.code} to your accommodation. Confirm terminal, local arrival time and passenger capacity.</p>
    {transfer&&<a href={transfer} target="_blank" rel="noopener noreferrer sponsored" className={external}>Find transfers at {airport.code}<ArrowUpRight size={15} aria-hidden="true"/></a>}
    <Link prefetch={false} href="/transfers#transfer-provider-heading" className={action}>Compare transfer providers</Link>
   </article>
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <CarFront size={24} className="text-[var(--gold)]" aria-hidden="true"/><h3 className="font-bold">Airport car rental</h3>
    <p className="text-sm text-[var(--text-soft)]">Search rentals using {airport.city} and {airport.code}. Choose pickup and return dates, exact location, insurance and deposit with the provider.</p>
    {cars&&<a href={cars} target="_blank" rel="noopener noreferrer sponsored" className={external}>Find cars at {airport.code}<ArrowUpRight size={15} aria-hidden="true"/></a>}
    <Link prefetch={false} href="/cars#car-rental-offers" className={action}>Compare rental providers</Link>
   </article>
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <Compass size={24} className="text-[var(--gold)]" aria-hidden="true"/><h3 className="font-bold">Explore {airport.city}</h3><p className="text-sm text-[var(--text-soft)]">Find local tours and experiences for the exact city and country.</p><Link prefetch={false} href={tours} className={action}>Discover experiences</Link>
    {airportByCode(airport.code)&&<Link prefetch={false} href={"/travel/airports/"+airport.code.toLowerCase()} className={action}>Airport guide</Link>}
   </article>
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <Plane size={24} className="text-[var(--gold)]" aria-hidden="true"/><h3 className="font-bold">Other nearby airports</h3>
    {other.length?<ul className="space-y-2 text-sm">{other.map(({airport:alt,km})=><li key={alt.code}><strong>{alt.code} · {alt.city}</strong> <span className="text-[var(--text-soft)]">({Math.round(km)} km straight line)</span></li>)}</ul>:<p className="text-sm text-[var(--text-soft)]">No other measured airports are available in the reference coverage.</p>}
    <p className="text-xs text-[var(--text-soft)]">Never substitute airports without checking your actual ticket and ground transport.</p><Link prefetch={false} href="/travel/airports" className={action}>Airport explorer</Link>
   </article>
  </div>}
  <section aria-labelledby="flight-protection-title" className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
   <h3 id="flight-protection-title" className="flex items-center gap-2 text-lg font-bold"><ShieldCheck size={20} className="text-[var(--gold)]" aria-hidden="true"/>Flight protection &amp; disruption support</h3>
   <p className="mt-2 text-sm text-[var(--text-soft)]">Compare independent claim eligibility, refund assistance and optional protection. Compensation is not guaranteed. Refunds, rebooking and baggage claims should also be raised with your airline or ticket seller.</p>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-[var(--border)] p-3"><h4 className="font-semibold">Delayed, cancelled or missed connection</h4><p className="text-xs leading-5 text-[var(--text-soft)]">Eligibility and service fees vary by route, airline and circumstances.</p>
     <a href="/flights/out/airhelp" target="_blank" rel="noopener noreferrer sponsored" className={external}>Check compensation eligibility<ArrowUpRight size={15} aria-hidden="true"/></a>
     <a href="/flights/out/compensair" target="_blank" rel="noopener noreferrer sponsored" className={action}>Compare claim assistance<ArrowUpRight size={15} aria-hidden="true"/></a>
    </div>
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-[var(--border)] p-3"><h4 className="font-semibold">Refunds, cancellations &amp; ticket flexibility</h4><p className="text-xs leading-5 text-[var(--text-soft)]">Check the seller's change fees, refund method, cancellation rules and baggage allowance before purchase. Insurance is separate and subject to exclusions.</p><Link prefetch={false} href="/insurance" className={action}>Explore travel protection</Link><a href="/flights/out/ekta" target="_blank" rel="noopener noreferrer sponsored" className={action}>Review another protection option<ArrowUpRight size={15} aria-hidden="true"/></a></div>
   </div>
   <div className="mt-3 flex flex-wrap gap-2"><a href="/flights/out/yesim" target="_blank" rel="noopener noreferrer sponsored" className={action}><Wifi size={16} aria-hidden="true"/>Travel connectivity</a><a href="/flights/out/radical" target="_blank" rel="noopener noreferrer sponsored" className={action}><Luggage size={16} aria-hidden="true"/>Luggage storage</a></div>
  </section>
 </section>;
}
