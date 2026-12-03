"use client";

import {useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowRight, ArrowUpRight, CalendarDays, Compass, Hotel, MapPin, Plane, Search, Ticket, TrainFront} from "lucide-react";
import MobileAppHeader from "./MobileAppHeader";
import AppJourneyStrip from "./AppJourneyStrip";
import WorldwideTicketExplorer from "@/app/tickets/WorldwideTicketExplorer";
import {filterStadiums, findStadium, stadiums} from "@/lib/travel/stadiums";
import {stadiumAffiliateHref} from "@/lib/travel/stadium-affiliates";
import {venueLocations} from "@/lib/travel/stadium-concierge";
import {LUXURY_VISUALS, venueVisual} from "@/lib/destinations/visual-media";

const featured=["melbourne-cricket-ground","wankhede-stadium","tokyo-dome"];
const ordered=[...stadiums].sort((a,b)=>{
 const rank=(slug:string)=>featured.includes(slug)?featured.indexOf(slug):featured.length;
 return rank(a.slug)-rank(b.slug);
});

/** Native, catalogue-backed matchday discovery. Filtering and venue selection
 * are local; only an explicit booking/source link leaves the installed app. */
export default function AppMatchday({initialQuery="",initialVenue=""}:{initialQuery?:string;initialVenue?:string}){
 const [query,setQuery]=useState(initialQuery.slice(0,80));
 const [showAll,setShowAll]=useState(false);
 const venue=findStadium(initialVenue)||findStadium(featured[0])!;
 const matches=filterStadiums(ordered,query,"");
 const visible=query||showAll?matches:matches.slice(0,3);
 const stayHref="/app/hotels?"+new URLSearchParams({city:venue.city,country:venue.countryCode});
 const venueHref=(slug:string)=>"/app/services/stadiums?"+new URLSearchParams({venue:slug})+"#venue-guide";
 const tripLinks=[
  {label:"Find Stays",href:stayHref,Icon:Hotel},
  {label:"Match Tickets",href:"#venue-guide",Icon:Ticket},
  {label:"Flights",href:"/app/flights",Icon:Plane},
  {label:"Packages",href:"/app/packages",Icon:Compass},
 ];
 const products=(venue.products||[]).flatMap(product=>{
  const href=stadiumAffiliateHref(product,venue.slug);
  return href?[{...product,href}]:[];
 });
 return <main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(94px+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
   <header>
    <h1 className="font-heading text-lg! font-semibold! leading-tight!">Matchday & Events</h1>
    <nav aria-label="Matchday travel" className="mt-3 flex gap-2 overflow-x-auto pb-2">
     {tripLinks.map(({label,href})=><Link key={label} href={href} prefetch={false} aria-current={label==="Match Tickets"?"page":undefined} className={(label==="Match Tickets"?"gth-btn":"gth-glass")+" inline-flex min-h-11 shrink-0 items-center justify-center rounded-full px-3 text-xs font-semibold"}>{label}</Link>)}
    </nav>
    <section aria-labelledby="matchday-search-heading" className="gth-glass mt-2 rounded-2xl p-3">
     <div className="flex items-center justify-between gap-2"><h2 id="matchday-search-heading" className="text-sm! font-semibold!">Plan your matchday</h2><Ticket size={19} aria-hidden="true" className="text-[var(--gold)]"/></div>
     <label className="mt-2 flex min-h-11 items-center gap-2 rounded-full bg-[var(--bg)] px-3"><Search size={17} aria-hidden="true" className="shrink-0 text-[var(--text-soft)]"/><span className="sr-only">Find a stadium or city</span><input type="search" value={query} onChange={event=>{setQuery(event.target.value);setShowAll(false);}} maxLength={80} placeholder="MCG, Mumbai, Tokyo…" className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-[var(--text)]"/></label>
    </section>
   </header>
   <section aria-labelledby="matchday-hubs-heading" className="mt-4">
    <div className="mb-2 flex min-h-11 items-center justify-between gap-2"><h2 id="matchday-hubs-heading" className="text-base! font-semibold!">Stadium hubs</h2>{query?<span role="status" className="text-xs text-[var(--text-soft)]">{matches.length} matches</span>:<button type="button" aria-label={showAll?"Show featured hubs":"Browse all "+stadiums.length+" venues"} onClick={()=>setShowAll(!showAll)} className="gth-glass min-h-11 shrink-0 rounded-full px-3 text-[10px]">{showAll?"Featured hubs":stadiums.length+" venue guides"}</button>}</div>
    <div data-matchday-hubs className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
     {visible.map((hub,index)=><Link key={hub.slug} href={venueHref(hub.slug)} prefetch={false} aria-current={hub.slug===initialVenue?"true":undefined} className="gth-glass w-[64%] min-w-44 max-w-64 shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--border)] sm:w-64">
      <div className="relative h-36 bg-[var(--bg-soft)]"><Image unoptimized src={hub.slug==="tokyo-dome"?LUXURY_VISUALS.tokyo:venueVisual(hub.slug)} alt="" fill sizes="256px" priority={index===0} className="object-cover"/><span className="absolute right-2 top-2 rounded-full bg-[var(--card-strong)] px-2 py-1 text-[10px] text-[var(--text)]">Illustrative visual</span></div>
      <div className="p-3"><p className="text-xs text-[var(--text-soft)]">{hub.city}</p><h3 className="mt-1 truncate text-sm! font-semibold!">{hub.slug===featured[0]?"Melbourne (MCG)":hub.name}</h3><span className="mt-2 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-[var(--gold)]">Explore hub <ArrowRight size={14} aria-hidden="true"/></span></div>
     </Link>)}
    </div>
    {matches.length===0&&<p role="status" className="gth-glass rounded-xl p-4 text-sm text-[var(--text-soft)]">No matching venue guide. Search other events and ticket sources below.</p>}
   </section>
   <nav aria-label="Build your matchday trip" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {tripLinks.map(({label,href,Icon})=><Link key={label} href={href} prefetch={false} className="gth-glass flex min-h-16 min-w-0 items-center gap-2 rounded-xl p-3"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-soft)] text-[var(--gold)]"><Icon size={20} aria-hidden="true"/></span><span className="text-xs font-semibold">{label}</span></Link>)}
   </nav>
   <section id="venue-guide" aria-labelledby="matchday-venue-title" className="gth-glass mt-5 scroll-mt-24 rounded-2xl p-4 sm:p-5">
    <p className="flex items-center gap-1 text-xs text-[var(--text-soft)]"><MapPin size={14} aria-hidden="true"/>{venue.city}, {venue.country} · {venue.sports.join(" / ")}</p>
    <h2 id="matchday-venue-title" className="mt-2 text-lg! font-semibold!">{venue.name}</h2>
    <p className="mt-3 text-sm leading-6 text-[var(--text-soft)]">{venue.overview}</p>
    <div className="mt-4 flex flex-wrap gap-2">
     <a href={venue.schedule.url} target="_blank" rel="noopener noreferrer" className="gth-btn-gold inline-flex min-h-11 items-center gap-2 px-3 text-xs font-semibold">Event calendar <CalendarDays size={15} aria-hidden="true"/></a>
     {venue.tickets&&<a href={venue.tickets.url} target="_blank" rel="noopener noreferrer" className="gth-btn inline-flex min-h-11 items-center gap-2 px-3 text-xs">Ticket information <ArrowUpRight size={15} aria-hidden="true"/></a>}
     {venue.experience&&<a href={venue.experience.url} target="_blank" rel="noopener noreferrer" className="gth-btn inline-flex min-h-11 items-center gap-2 px-3 text-xs">Venue experiences <ArrowUpRight size={15} aria-hidden="true"/></a>}
    </div>
    <details className="mt-4 rounded-xl border border-[var(--border)] p-3"><summary className="min-h-8 cursor-pointer text-sm font-semibold">Seats, entry & getting there</summary><p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">{venue.seating}</p><p className="mt-3 flex items-start gap-2 text-sm leading-6 text-[var(--text-soft)]"><TrainFront size={18} className="mt-1 shrink-0" aria-hidden="true"/>{venueLocations[venue.slug]?.transit}</p>{venue.seatMap&&<a href={venue.seatMap.url} target="_blank" rel="noopener noreferrer" className="gth-btn mt-3 inline-flex min-h-11 items-center px-3 text-xs">View seating guide</a>}</details>
    {products.length>0&&<div className="mt-4 grid gap-3 sm:grid-cols-2">{products.map(product=><article key={product.href} className="rounded-xl border border-[var(--border)] p-3"><p className="text-[10px] text-[var(--text-soft)]">{product.kind}</p><h3 className="mt-1 text-sm! font-semibold!">{product.label}</h3><a href={product.href} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn mt-3 inline-flex min-h-11 items-center gap-2 px-3 text-xs">{product.kind==="Event tickets"?"Explore event tickets":"Explore venue tour"}<ArrowUpRight size={15} aria-hidden="true"/></a></article>)}</div>}
    <p className="mt-4 text-xs leading-5 text-[var(--text-soft)]">Calendars and venue tours do not include match admission unless stated. The organizer or seller confirms dates, seats, prices and booking terms.</p>
    <Link href={stayHref} prefetch={false} className="gth-btn mt-3 inline-flex min-h-11 items-center gap-2 px-3 text-xs">Find stays in {venue.city}<ArrowRight size={15} aria-hidden="true"/></Link>
   </section>
   <AppJourneyStrip city={venue.city} countryCode={venue.countryCode} flightCity={venue.flightCity}/>
   <details className="gth-glass mt-4 rounded-2xl p-4" open={Boolean(initialQuery)}><summary className="min-h-11 cursor-pointer text-sm font-semibold">Worldwide sports, concerts & theatre</summary><WorldwideTicketExplorer compact appMode initialQuery={initialQuery}/></details>
   <p className="mt-4 text-center text-xs text-[var(--text-soft)]">One trip, connected services · <Link href="/affiliate-disclosure" prefetch={false} className="underline">Affiliate disclosure</Link></p>
  </div>
 </main>;
}
