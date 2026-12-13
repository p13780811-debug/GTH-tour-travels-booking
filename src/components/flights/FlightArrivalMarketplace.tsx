import Link from "next/link";
import {ArrowUpRight,Compass,MapPin,Plane,ShieldCheck,Luggage,Wifi} from "lucide-react";
import {resolveWorldwideAirport,nearbyWorldwideAirports} from "@/lib/flights/worldwide-airports.server";
import {airportByCode} from "@/lib/travel/nuiteeAirportDirectory";
import {buildPartnerSearch,partnerSearchHref} from "@/lib/travel/partner-search";
import {destinationExperienceLinks,reviewedKlookExperienceHref} from "@/lib/tours/destination-partner-catalog";
import {resolveLinkPreferences} from "@/lib/router/deepLinkFactory";

import type {FlightComparison,ComparisonSurface} from "@/lib/flights/partner-comparison";
import FlightAirportHotels from "./FlightAirportHotels";
import {transportBookingHref} from "@/lib/travel/transport-marketplace-context";
const tile="gth-glass flex min-w-0 flex-col gap-2 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4";
const emblem="gth-glass mb-1 flex h-16 items-center justify-center rounded-xl text-[var(--gold)]";
const benefit="text-sm text-[var(--text-soft)]";
const action="gth-btn mt-auto inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm font-semibold";
const external="gth-btn-gold mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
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
export default async function FlightArrivalMarketplace({context,surface,children,banners}:{banners?:Record<"transfers"|"cars"|"train",React.ReactNode>;children?:React.ReactNode;context:FlightComparison|null;surface:ComparisonSurface}){
 const validOrigin=context&&await resolveWorldwideAirport(context.origin).catch(()=>null);
 const airport=validOrigin?await resolveWorldwideAirport(context?.destination).catch(()=>null):null;
 const other=airport?await nearbyWorldwideAirports(airport.code).catch(()=>[]):[];
 const destination=airport?(airport.city||airport.name).replace(/[^\p{L}\p{M}\p{N} .’'-]/gu," ").trim().slice(0,60)+" "+airport.code+" "+airport.countryCode:"";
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
   {airport&&<p className={benefit}><MapPin size={15} className="inline" aria-hidden="true"/> {airport.name} ({airport.code}) · {airport.countryCode}</p>}
  </header>
  {airport&&context&&<FlightAirportHotels key={airport.code+":"+context.departDate+":"+context.returnDate+":"+context.people+":"+context.currency} airport={airport} departure={context.departDate} returnDate={context.returnDate} people={context.people} currency={prefs.currency} surface={surface}/>}
  {airport&&children}
  {airport&&<div data-flight-addon-strip="true" className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
   {transfer&&<article className={tile}>
    {banners?.transfers}
    <h3 className="font-bold">Airport pickup &amp; transfers</h3>
    <p className={benefit}>Arrange a ride to your stay.</p>
    <a href={transfer} target="_blank" rel="noopener noreferrer sponsored" className={external}>Find transfers at {airport.code}<ArrowUpRight size={15} aria-hidden="true"/></a>
   </article>}
   {cars&&<article className={tile}>
    {banners?.cars}
    <h3 className="font-bold">Airport car rental</h3>
    <p className={benefit}>Pick up a car on arrival.</p>
    <a href={cars} target="_blank" rel="noopener noreferrer sponsored" className={external}>Find cars at {airport.code}<ArrowUpRight size={15} aria-hidden="true"/></a>
   </article>}
   {tours&&<article className={tile}>
    <Compass size={48} className="my-6 text-[var(--gold)]" aria-hidden="true"/>
    <h3 className="font-bold">Explore {airport.city||airport.name}</h3>
    <p className={benefit}>Discover local highlights and guided walks.</p>
    <a href={tours} target="_blank" rel="noopener noreferrer sponsored" className={external}>Tours &amp; activities<ArrowUpRight size={15} aria-hidden="true"/></a>
   </article>}
   {onward&&<article className={tile}>
    {banners?.train}
    <h3 className="font-bold">Airport connections</h3>
    <p className={benefit}>Explore onward travel by rail.</p>
    <Link prefetch={false} href={transportBookingHref("airport-train",onward)} className={action}>Find local trains</Link>
   </article>}
  </div>}
  <section aria-label="Travel essentials" className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
   <div className={tile}>
    <div className={emblem}><Wifi size={34} aria-hidden="true"/></div>
    <h3 className="font-bold">Travel eSIM</h3><p className={benefit}>Stay connected from touchdown.</p>
    <a href="/flights/out/yesim" target="_blank" rel="noopener noreferrer sponsored" className={action}>Explore data plans</a>
   </div>
   <div className={tile}>
    <div className={emblem}><Luggage size={34} aria-hidden="true"/></div>
    <h3 className="font-bold">Luggage storage</h3><p className={benefit}>Explore hands-free before check-in.</p>
    <a href="/flights/out/radical" target="_blank" rel="noopener noreferrer sponsored" className={action}>Find storage</a>
   </div>
   <div className={tile}>
    <div className={emblem}><Plane size={34} aria-hidden="true"/></div>
    <h3 className="font-bold">Flight delays</h3><p className={benefit}>Check options for disrupted flights.</p>
    <a href="/flights/out/airhelp" target="_blank" rel="noopener noreferrer sponsored" className={action}>Check eligibility</a>
   </div>
   <div className={tile}>
    <div className={emblem}><ShieldCheck size={34} aria-hidden="true"/></div>
    <h3 className="font-bold">Travel protection</h3><p className={benefit}>Review cover for cancellations and delays.</p>
    <Link prefetch={false} href="/insurance" className={action}>Explore travel protection</Link>
   </div>
  </section>
  <div className="flex flex-wrap gap-4 text-sm underline">
   <a href="/flights/out/compensair" target="_blank" rel="noopener noreferrer sponsored">Compare claim assistance</a>
   {airport?.city&&<Link prefetch={false} href={"/attractions?"+new URLSearchParams({city:airport.city,country:airport.countryCode})}>Attractions in {airport.city}</Link>}
   {airport&&airportByCode(airport.code)&&<Link prefetch={false} href={"/travel/airports/"+airport.code.toLowerCase()}>Airport guide</Link>}
   {airport&&<Link prefetch={false} href="/travel/airports">Airport explorer</Link>}
  </div>
  {other.length>0&&<details className="text-sm">
   <summary className="cursor-pointer font-semibold">Other nearby airports</summary>
   <ul className="mt-2 space-y-2">{other.map(({airport:alt,km})=><li key={alt.code}>{alt.code} · {alt.city||alt.name} ({Math.round(km)} km straight line)</li>)}</ul>
  </details>}
 </section>;
}
