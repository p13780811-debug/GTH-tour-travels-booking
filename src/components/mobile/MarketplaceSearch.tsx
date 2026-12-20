"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import localFont from "next/font/local";
import ThemeToggle from "@/components/ThemeToggle";
import MarketplacePlaceField from "./MarketplacePlaceField";
import {bookingTabStyle} from "@/lib/ui/booking-tab-style";
import {CURRENCIES,LOCALES} from "@/lib/router/deepLinkFactory";
import { BedDouble, BusFront, Compass, Plane, Search, Ticket } from "lucide-react";

const heading = localFont({ src: "../travel/fonts/cinzel-latin.woff2", weight: "400 900", display: "swap" });
const modes = [
  ["hotels", "Hotels", BedDouble], ["ground", "Trains & Buses", BusFront], ["flights", "Flights", Plane],
  ["tours", "Tours & Experiences", Compass], ["tickets", "Stadium Tickets", Ticket],
] as const;
const field = "mt-1 block h-11 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--gold)]";
const subscribe = () => () => {};

export default function MarketplaceSearch({ surface }: { surface: "app" | "web" }) {
  const [mode, setMode] = useState<(typeof modes)[number][0]>("hotels");
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const invalid = useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get("marketplace") === "invalid", () => false);
  const route = mode === "ground" || mode === "flights";
  const [geo,setGeo]=useState<{city:string;country:string}|null>(null);
  useEffect(()=>{const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),2500);fetch("/api/marketplace/geo",{signal:controller.signal,cache:"no-store"}).then(r=>r.ok?r.json():null).then(v=>{if(!controller.signal.aborted&&v&&typeof v.city==="string"&&v.city.length>=2&&v.city.length<=75&&/^[A-Z]{2}$/.test(v.country))setGeo({city:v.city,country:v.country});}).catch(()=>{}).finally(()=>clearTimeout(timeout));return()=>{clearTimeout(timeout);controller.abort();};},[]);

  return <section id="marketplace-search" aria-labelledby="marketplace-search-title" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-4 text-[var(--text)] sm:px-6">
    <div className="gth-glass rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="marketplace-search-title" className={heading.className + " text-2xl font-bold"}>Find your next trip</h2>
        {surface === "web" && <ThemeToggle/>}
      </div>
      <div role="group" aria-label="Booking categories" className="mt-3 flex gap-2 overflow-x-auto scrollbar-hide pb-2">
        {modes.map(([id, label, Icon]) => <button type="button" key={id} aria-pressed={id === mode} disabled={!hydrated} onClick={() => setMode(id)}
          className={bookingTabStyle(mode===id)}>
          <Icon size={17} aria-hidden="true" />{label}
        </button>)}
      </div>
      <p id="marketplace-mode-caption" className="mt-2 text-sm leading-5 text-[var(--text-soft)]">{mode==="hotels"?"Choose a city, stay dates and guests.":mode==="flights"?"Search by city, airport name or IATA code.":mode==="ground"?"Select your departure city, destination and transport type.":mode==="tours"?"Choose a city to explore tours and experiences.":"Enter an event, stadium or city."}</p>
      {invalid && <p role="alert" className="mt-2 text-sm">Check the destination, dates and traveller count, then try again.</p>}
      <form key={mode} action="/go/marketplace" method="get" aria-label="Travel booking search" aria-describedby="marketplace-mode-caption" className="mt-3 grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="surface" value={surface} />
        {route ? (["from","to"] as const).map((name,index)=><MarketplacePlaceField key={name} name={name} label={index===0?"From":"To"} placeholder={mode==="flights"?(index?"e.g. Kolkata or CCU":"e.g. Mumbai or BOM"):(index?"Destination city":"Departure city")} airport={mode==="flights"} worldwideAirport={mode==="flights"} ground={mode==="ground"} suggestedLocation={index===0?geo:undefined} field={field}/>) : mode==="tickets" ? <label className="col-span-2 text-xs font-semibold">Event, venue or city<input name="city" className={field} required minLength={2} maxLength={75} placeholder="Event, stadium or city"/></label> : <div className="col-span-2"><MarketplacePlaceField name="city" label="Destination" suggestedLocation={mode==="hotels"?geo:undefined} field={field}/></div>}
        {(route || mode === "hotels") && <label className="text-xs font-semibold">{mode === "hotels" ? "Check-in" : "Departure"}
          <input name="start" type="date" className={field} required />
        </label>}
        {mode === "hotels" && <label className="text-xs font-semibold">Check-out
          <input name="end" type="date" className={field} required />
        </label>}
        {(route || mode === "hotels") && <label className="text-xs font-semibold">{mode === "hotels" ? "Adults" : "Travellers"}
          <select name="people" className={field} defaultValue={mode === "hotels" ? "2" : "1"}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(count => <option key={count}>{count}</option>)}
          </select>
        </label>}
        {mode === "ground" && <>
          <label className="text-xs font-semibold">Transport type
            <select name="ground" className={field}><option value="train">Train</option><option value="bus">Bus</option><option value="ferry">Ferry</option><option value="transfer">Airport transfer</option></select>
          </label>
          <input type="hidden" name="provider" value="auto"/>
        </>}
        <label className="text-xs font-semibold">Currency<select name="currency" defaultValue="" className={field}><option value="">Automatic / saved</option>{CURRENCIES.map(value=><option key={value}>{value}</option>)}</select></label>
        <label className="text-xs font-semibold">Language<select name="locale" defaultValue="" className={field}><option value="">Automatic / saved</option>{LOCALES.map(value=><option key={value} value={value}>{value.toUpperCase()}</option>)}</select></label>
        <button type="submit" className="gth-btn-gold col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold sm:col-span-1">
          <Search size={17} aria-hidden="true" />{mode === "hotels" ? "Find rooms" : mode === "tickets" ? "Find tickets" : mode==="flights"?"Find flights":"Search"}
        </button>
      </form>
      <p className="mt-2 text-xs text-[var(--text-soft)]">Confirm dates, availability and final prices with the booking provider. {mode === "hotels" && "Some destination listing partners require you to confirm dates and guests on their site."}</p>
    </div>
  </section>;
}
