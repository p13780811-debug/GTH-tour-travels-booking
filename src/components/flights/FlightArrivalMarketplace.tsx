import {Suspense} from "react";
import {ArrivalPhoto,ArrivalTours,arrivalPhotos} from "./ArrivalExtras";
import Link from "next/link";
import {ArrowUpRight,MapPin,ShieldCheck,Luggage,Wifi} from "lucide-react";
import {resolveWorldwideAirport,nearbyWorldwideAirports} from "@/lib/flights/worldwide-airports.server";
import {airportByCode} from "@/lib/travel/nuiteeAirportDirectory";
import {buildPartnerSearch,partnerSearchHref} from "@/lib/travel/partner-search";
import {destinationExperienceLinks,reviewedKlookExperienceHref} from "@/lib/tours/destination-partner-catalog";
import {resolveLinkPreferences} from "@/lib/router/deepLinkFactory";

import type {FlightComparison,ComparisonSurface} from "@/lib/flights/partner-comparison";
import FlightAirportHotels from "./FlightAirportHotels";
import {transportBookingHref} from "@/lib/travel/transport-marketplace-context";
const action="gth-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
const external="gth-btn-gold inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
// PR326: reviewed regional category, otherwise exact city/country results.
export function flightArrivalActivitiesHref(airport:Awaited<ReturnType<typeof resolveWorldwideAirport>>){
 if(!airport||! /^[A-Z]{2}$/.test(airport.countryCode))return null;
 if(airport.code==="DPS"&&airport.countryCode==="ID")return reviewedKlookExperienceHref("c8-bali","activities");
 const city=(airport.city||airport.name).replace(/[^\p{L}\p{M}\p{N} .’'-]/gu," ").trim().replace(/\s+/gu," ");
 if(!city)return null;
 const country=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(airport.countryCode);
 if(!country)return null;
 const reviewed=destinationExperienceLinks(city,country,"activities").klook;
 const target=reviewed?new URL(reviewed).searchParams.get("u"):null;
 if(target&&new URL(target).pathname.endsWith("/1-things-to-do/"))return reviewed;
 return buildPartnerSearch({kind:"activities",destination:city+" "+country,category:"tours and activities"});
}
export default async function FlightArrivalMarketplace({context,surface}:{context:FlightComparison|null;surface:ComparisonSurface}){
 const airport=await resolveWorldwideAirport(context?.destination).catch(()=>null);
 const other=airport?await nearbyWorldwideAirports(airport.code).catch(()=>[]):[];
 const destination=airport?(airport.city||airport.name).replace(/[^\p{L}\p{M}\p{N} .’'-]/gu," ").trim().slice(0,60)+" "+airport.code+" "+airport.countryCode:"";
 const photos=airport?arrivalPhotos(airport.code):[];
 const transfer=airport?partnerSearchHref("transfers",destination):null;
 const cars=airport?partnerSearchHref("cars",destination):null;
 const tours=flightArrivalActivitiesHref(airport);
 const prefs=resolveLinkPreferences({selected:{currency:context?.currency||undefined},destinationCountry:airport?.countryCode});
 const onward=airport&&context?{
  from:airport.code,to:[airport.city,airport.countryCode].filter(Boolean).join(", "),
  date:context.departDate,returnDate:"",people:context.people,currency:prefs.currency,locale:prefs.locale
 }:null;
 return <section id="flight-arrival-marketplace" aria-labelledby="flight-arrival-title" className="mt-8 min-w-0 scroll-mt-36 space-y-4 sm:mt-10">
  <header><p className="text-xs font-bold uppercase tracking-widest text-[var(--gold)]">Complete your journey</p>
   <h2 id="flight-arrival-title" className="mt-1 text-xl font-bold sm:text-2xl">{airport?"Plan your arrival in "+(airport.city||airport.name):"Flight support and onward travel"}</h2>
   {airport?<p className="mt-2 text-sm text-[var(--text-soft)]"><MapPin size={15} className="inline" aria-hidden="true"/> {airport.name} ({airport.code}) · {airport.countryCode}. Confirm the actual airport and local arrival date on your selected ticket.</p>:<p className="mt-2 text-sm text-[var(--text-soft)]">Select a supported exact arrival airport to see destination-specific hotel and ground transport options.</p>}
  </header>
  {airport&&context&&<FlightAirportHotels key={airport.code+":"+context.departDate+":"+context.returnDate+":"+context.people+":"+context.currency} airport={airport} departure={context.departDate} returnDate={context.returnDate} people={context.people} currency={prefs.currency} surface={surface}/>}
  {airport?.city&&<Suspense fallback={null}><ArrivalTours city={airport.city} countryCode={airport.countryCode}/></Suspense>}
  {airport&&<div data-flight-addon-strip="true" className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <ArrivalPhoto photo={photos[0]}/><h3 className="font-bold">Airport pickup &amp; transfers</h3>
    <p className="text-sm text-[var(--text-soft)]">Compare pickup and onward journeys from {airport.code} to your accommodation. Confirm terminal, local arrival time and passenger capacity.</p>
    {onward&&<Link prefetch={false} href={transportBookingHref("airport-train",onward)} className={action}>Local trains and airport connections</Link>}
    {transfer&&<a href={transfer} target="_blank" rel="noopener noreferrer sponsored" className={external}>Find transfers at {airport.code}<ArrowUpRight size={15} aria-hidden="true"/></a>}
    
   </article>
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <ArrivalPhoto photo={photos[1]}/><h3 className="font-bold">Airport car rental</h3>
    <p className="text-sm text-[var(--text-soft)]">Search rentals using {airport.city} and {airport.code}. Choose pickup and return dates, exact location, insurance and deposit with the provider.</p>
    {cars&&<a href={cars} target="_blank" rel="noopener noreferrer sponsored" className={external}>Find cars at {airport.code}<ArrowUpRight size={15} aria-hidden="true"/></a>}
    
   </article>
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <ArrivalPhoto photo={photos[2]}/><h3 className="font-bold">Explore {airport.city||airport.name}</h3><p className="text-sm text-[var(--text-soft)]">Find local tours and experiences for the exact city and country.</p>{tours&&<a href={tours} target="_blank" rel="noopener noreferrer sponsored" className={external}>Tours &amp; activities<ArrowUpRight size={15} aria-hidden="true"/></a>}
    {airport.city&&<Link prefetch={false} href={"/attractions?"+new URLSearchParams({city:airport.city,country:airport.countryCode})} className={action}>Attractions in {airport.city}</Link>}
    {airportByCode(airport.code)&&<Link prefetch={false} href={"/travel/airports/"+airport.code.toLowerCase()} className={action}>Airport guide</Link>}
   </article>
   <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
    <ArrivalPhoto photo={photos[3]}/><h3 className="font-bold">Other nearby airports</h3>
    {other.length?<ul className="space-y-2 text-sm">{other.map(({airport:alt,km})=><li key={alt.code}><strong>{alt.code} · {alt.city||alt.name}</strong> <span className="text-[var(--text-soft)]">({Math.round(km)} km straight line)</span></li>)}</ul>:<p className="text-sm text-[var(--text-soft)]">No other measured airports are available in the reference coverage.</p>}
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
