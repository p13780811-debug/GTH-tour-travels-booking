import Link from "next/link";
import {ArrowUpRight,CarFront,Compass,MapPin,Plane,ShieldCheck,Luggage,Wifi} from "lucide-react";
import {resolveWorldwideAirport,nearbyWorldwideAirports} from "@/lib/flights/worldwide-airports.server";
import {airportByCode} from "@/lib/travel/nuiteeAirportDirectory";
import {buildPartnerSearch,partnerSearchHref,trackKlookDestination} from "@/lib/travel/partner-search";
import {destinationExperienceLinks} from "@/lib/tours/destination-partner-catalog";
import {resolveLinkPreferences} from "@/lib/router/deepLinkFactory";

import type {FlightComparison,ComparisonSurface} from "@/lib/flights/partner-comparison";
import FlightAirportHotels from "./FlightAirportHotels";
const action="gth-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
const stripAction="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-center text-xs font-semibold hover:bg-[var(--bg-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]";
// Use a reviewed regional listing for the Bali airport; no guessed provider IDs.
export function flightArrivalActivitiesHref(airport:ReturnType<typeof resolveWorldwideAirport>){
 if(!airport||! /^[A-Z]{2}$/.test(airport.countryCode))return null;
 if(airport.code==="DPS"&&airport.countryCode==="ID")
  return trackKlookDestination(new URL("https://www.klook.com/en-IN/destination/c8-bali/1-things-to-do/"),"gth_flight_arrival_activities");
 const city=(airport.city||airport.name).replace(/[^\p{L}\p{M}\p{N} .’'-]/gu," ").trim().replace(/\s+/gu," ");
 if(!city)return null;
 const country=new Intl.DisplayNames(["en"],{type:"region"}).of(airport.countryCode);
 if(!country)return null;
 // Things-to-do destination categories cover both tours and activities.
 const reviewed=destinationExperienceLinks(city,country,"activities").klook;
 const target=reviewed?new URL(reviewed).searchParams.get("u"):null;
 if(target&&new URL(target).pathname.endsWith("/1-things-to-do/"))return reviewed;
 // Unmapped airports use one prefilled combined supplier search, not a generic page.
 return buildPartnerSearch({kind:"activities",destination:city+" "+country,category:"tours and activities"});
}
export default function FlightArrivalMarketplace({context,surface}:{context:FlightComparison|null;surface:ComparisonSurface}){
 const airport=resolveWorldwideAirport(context?.destination);
 const other=airport?nearbyWorldwideAirports(airport.code):[];
 const destination=airport?(airport.city||airport.name).replace(/[^\p{L}\p{M}\p{N} .’'-]/gu," ").trim().slice(0,60)+" "+airport.code+" "+airport.countryCode:"";
 const transfer=airport?partnerSearchHref("transfers",destination):null;
 const cars=airport?partnerSearchHref("cars",destination):null;
 const tours=flightArrivalActivitiesHref(airport);
 const prefs=resolveLinkPreferences({selected:{currency:context?.currency||undefined},destinationCountry:airport?.countryCode});
 return <section id="flight-arrival-marketplace" aria-labelledby="flight-arrival-title" className="mt-8 min-w-0 scroll-mt-36 space-y-4 sm:mt-10">
  <header><p className="text-xs font-bold uppercase tracking-widest text-[var(--gold)]">Complete your journey</p>
   <h2 id="flight-arrival-title" className="mt-1 text-xl font-bold sm:text-2xl">{airport?"Plan your arrival in "+(airport.city||airport.name):"Flight support and onward travel"}</h2>
   {airport?<p className="mt-2 text-sm text-[var(--text-soft)]"><MapPin size={15} className="inline" aria-hidden="true"/> {airport.name} ({airport.code}) · {airport.countryCode}. Confirm the actual airport and local arrival date on your selected ticket.</p>:<p className="mt-2 text-sm text-[var(--text-soft)]">Select a supported exact arrival airport to see destination-specific hotel and ground transport options.</p>}
  </header>
  {airport&&context&&<FlightAirportHotels key={airport.code+":"+context.departDate+":"+context.returnDate+":"+context.people+":"+context.currency} airport={airport} departure={context.departDate} returnDate={context.returnDate} people={context.people} currency={prefs.currency} surface={surface}/>}
  <nav aria-label="Additional travel services" data-flight-addon-strip="true" className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-2">
   <div className="grid min-w-0 grid-cols-2 gap-1 sm:grid-cols-4">
    {airport&&<a href={transfer??"/transfers"} target={transfer?"_blank":undefined} rel={transfer?"noopener noreferrer sponsored":undefined} className={stripAction}><CarFront size={20} className="text-[var(--gold)]" aria-hidden="true"/><span>Airport transfers</span><span className="text-[var(--text-soft)]">{airport.code}</span></a>}
    {airport&&<a href={cars??"/cars"} target={cars?"_blank":undefined} rel={cars?"noopener noreferrer sponsored":undefined} className={stripAction}><CarFront size={20} className="text-[var(--gold)]" aria-hidden="true"/><span>Car rentals</span><span className="text-[var(--text-soft)]">{airport.code}</span></a>}
    {airport&&tours&&<a href={tours} target="_blank" rel="noopener noreferrer sponsored" className={stripAction}><Compass size={20} className="text-[var(--gold)]" aria-hidden="true"/><span>Tours &amp; activities</span><span className="text-[var(--text-soft)]">{airport.city||airport.name}</span></a>}
    <a href="#flight-protection-title" className={stripAction}><ShieldCheck size={20} className="text-[var(--gold)]" aria-hidden="true"/><span>Flight protection</span><span className="text-[var(--text-soft)]">Delay &amp; cancellation</span></a>
   </div>
  </nav>
  <details className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
   <summary className="cursor-pointer text-sm font-semibold">Airport information &amp; more services</summary>
   {airport&&<div className="mt-3 space-y-2 text-sm">
    <p>Confirm your actual terminal, arrival time and pickup location before booking ground transport.</p>
    <div className="flex flex-wrap gap-2"><Link prefetch={false} href="/transfers#transfer-provider-heading" className={action}>Compare transfers</Link><Link prefetch={false} href="/cars#car-rental-offers" className={action}>Compare rental providers</Link>{airportByCode(airport.code)&&<Link prefetch={false} href={"/travel/airports/"+airport.code.toLowerCase()} className={action}>Airport guide</Link>}</div>
    <p className="flex items-center gap-2 font-semibold"><Plane size={16} aria-hidden="true"/>Other nearby airports</p>
    {other.length?<ul className="space-y-1">{other.map(({airport:alt,km})=><li key={alt.code}>{alt.code} · {alt.city||alt.name} ({Math.round(km)} km straight line)</li>)}</ul>:<p className="text-[var(--text-soft)]">No scheduled-service IATA airport found within 150 km.</p>}
    <Link prefetch={false} href="/travel/airports" className={action}>Airport explorer</Link>
   </div>}
   <div className="mt-3 flex flex-wrap gap-2"><a href="/flights/out/yesim" target="_blank" rel="noopener noreferrer sponsored" className={action}><Wifi size={16} aria-hidden="true"/>Travel connectivity</a><a href="/flights/out/radical" target="_blank" rel="noopener noreferrer sponsored" className={action}><Luggage size={16} aria-hidden="true"/>Luggage storage</a></div>
  </details>
  <section id="flight-protection-title" aria-label="Flight protection and disruption support" className="scroll-mt-36 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
   <div className="flex flex-wrap items-center gap-2"><ShieldCheck size={18} className="text-[var(--gold)]" aria-hidden="true"/><h3 className="text-sm font-semibold">Compare flight disruption assistance</h3></div>
   <div className="mt-2 flex flex-wrap gap-2"><a href="/flights/out/airhelp" target="_blank" rel="noopener noreferrer sponsored" className={action}>Check eligibility<ArrowUpRight size={14} aria-hidden="true"/></a><a href="/flights/out/compensair" target="_blank" rel="noopener noreferrer sponsored" className={action}>Compare claim help<ArrowUpRight size={14} aria-hidden="true"/></a><Link prefetch={false} href="/insurance" className={action}>Insurance</Link></div>
   <details className="mt-2 text-xs leading-5 text-[var(--text-soft)]"><summary className="cursor-pointer font-semibold">Refunds, cancellation, baggage &amp; ticket flexibility</summary><p className="mt-2">Eligibility and service fees vary. Compensation is not guaranteed. Contact the airline or ticket seller about refunds, rebooking, baggage and cancellation fees. Insurance has separate exclusions.</p><a href="/flights/out/ekta" target="_blank" rel="noopener noreferrer sponsored" className={action+" mt-2"}>More protection options<ArrowUpRight size={14} aria-hidden="true"/></a></details>
  </section>
 </section>;
}
