"use client";

import {ArrowUpRight} from "lucide-react";
import {transportComparison} from "./transport-comparison";
import type {JourneyMode} from "@/lib/travel/transport-console-data";

const labels:Record<JourneyMode,string>={train:"Train",bus:"Bus",ferry:"Ferry",transfer:"Transfer"};
const card="flex min-w-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4";
const link="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4";

export default function TransportComparison({mode,from,to,date,people}:{
 mode:JourneyMode;from:string;to:string;date:string;people:number;
}){
 const options=transportComparison({mode,from,to,date,people});
 if(!options)return <p role="status" className="mt-4 text-sm text-[var(--text-soft)]">Enter two different cities, a valid departure date and 1 to 8 passengers to compare.</p>;
 const r=options.retained;
 return <section className="mt-5 rounded-2xl border border-[var(--border)] p-4 sm:p-5" aria-labelledby="gth-transport-comparison">
  <h3 id="gth-transport-comparison" className="text-lg font-semibold">Compare options for your journey</h3>
  <p className="mt-2 break-words text-sm font-semibold">{r.from} → {r.to} · {labels[r.mode]} · <time dateTime={r.date}>{r.date}</time> · {r.people} {r.people===1?"passenger":"passengers"}</p>
  <p className="mt-2 text-sm text-[var(--text-soft)]">These are route matches, not live seats or prices. A missing match means GTH has not verified that option, not that the route has no service.</p>
  <div className="mt-4 grid gap-3 lg:grid-cols-3">
   <article className={card}>
    <h4 className="font-semibold">GTH · Check departures</h4>
    <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-soft)]">{options.expressHref?"This reviewed route keeps your departure date and passenger count in the booking handoff. Confirm both before paying.":"No verified 12Go route match for this itinerary."}</p>
    {options.expressHref&&<a className={link} href={options.expressHref} target="_blank" rel="noopener noreferrer sponsored">Check departures <ArrowUpRight size={15} aria-hidden="true"/></a>}
    <p className="mt-2 text-xs text-[var(--text-soft)]">Powered by 12Go for supported routes.</p>
   </article>
   <article className={card}>
    <h4 className="font-semibold">GTH · Compare route details</h4>
    <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-soft)]">{options.bookawaySource?"Bookaway has an exact route guide. This is a reference, not a booking link: your date and party stay here.":"No reviewed Bookaway route guide matches this itinerary."}</p>
    {options.bookawaySource&&<a className={link} href={options.bookawaySource} target="_blank" rel="noopener noreferrer">Read route guide <ArrowUpRight size={15} aria-hidden="true"/></a>}
   </article>
   <article className={card}>
    <h4 className="font-semibold">GTH · Discover route alternatives</h4>
    <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-soft)]">{options.discoveryHref?"Klook search opens with your route and transport type. Confirm the exact route, date and passengers before you book.":"No reviewed Klook option matches this itinerary and transport type."}</p>
    {options.discoveryHref&&<a className={link} href={options.discoveryHref} target="_blank" rel="noopener noreferrer sponsored">Explore this route <ArrowUpRight size={15} aria-hidden="true"/></a>}
   </article>
  </div>
  <p className="mt-3 text-xs leading-5 text-[var(--text-soft)]">Partners handle payment and confirmation. GTH PRO may earn a commission on eligible referral bookings.</p>
 </section>;
}
