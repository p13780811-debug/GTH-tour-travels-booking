"use client";

import {useState} from "react";
import {Hotel, Plane, Route, Building2, FileSearch, Ticket, TrainFront, BusFront, CarFront, MapPin, Search, ChevronDown} from "lucide-react";
import Link from "next/link";
import WorldwideStayWidget from "@/components/hotel/WorldwideStayWidget";
import {HOTEL_DESTINATIONS} from "@/lib/travel/hotel-reviewed-destinations";
import {resolveHotelDates} from "@/lib/travel/hotel-routing";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
const reviewedHotelPlaces=HOTEL_DESTINATIONS.map(([name,countryCode])=>({name,countryCode}));
import {HOTEL_CURRENCY_OPTIONS} from "@/lib/travel/hotel-currency";

const tabs = [
  {id:"stays", label:"Stays", Icon:Hotel},
  {id:"flights", label:"Flights", Icon:Plane},
  {id:"transport", label:"Transport", Icon:Route},
  {id:"estate", label:"Real Estate", Icon:Building2},
  {id:"tenders", label:"Tenders", Icon:FileSearch},
  {id:"tickets", label:"Tickets", Icon:Ticket},
] as const;
type Mode = typeof tabs[number]["id"];
const shortcuts = [
  {label:"Hotels", href:"/hotels", Icon:Hotel},
  {label:"Flights", href:"/flights", Icon:Plane},
  {label:"Trains", href:"/transport?mode=train", Icon:TrainFront},
  {label:"Buses & Ferries", href:"/transport?mode=bus", Icon:BusFront},
  {label:"Transfers", href:"/transport?mode=transfer", Icon:MapPin},
  {label:"Car Rentals", href:"/transport?mode=cars", Icon:CarFront},
  {label:"Real Estate", href:"/real-estate", Icon:Building2},
] as const;
const field = "mt-1 block min-h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[var(--text)]";
const textLabel = "block min-w-0 text-sm font-semibold text-[var(--text)]";

export default function HomepageSearchConsole({countries}:{countries:readonly {code:string;name:string}[]}){
  const [mode,setMode]=useState<Mode>("stays");
  const [expanded,setExpanded]=useState(false);
  const [country,setCountry]=useState("");
  const [currency,setCurrency]=useState("INR");
  const dates=resolveHotelDates(undefined,undefined);
  const choose=(next:Mode)=>{setMode(next);setExpanded(true);};
  return <section aria-label="Unified marketplace search" className="w-full min-w-0 max-w-none text-left">
    <button type="button" aria-expanded={expanded} aria-controls="home-unified-panel" onClick={()=>{setExpanded(v=>!v);}} className="gth-glass flex min-h-12 w-full items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--text)] md:hidden">
      <Search size={19} aria-hidden="true"/><span className="flex-1">Where would you like to go?</span><ChevronDown size={18} aria-hidden="true"/>
    </button>
    <div className="mt-3 grid grid-cols-4 gap-2 md:hidden" aria-label="Marketplace shortcuts">
      {shortcuts.map(({label,href,Icon})=><Link key={label} href={href} prefetch={false} className="flex min-h-20 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--card)] px-1 py-2 text-center text-xs font-semibold text-[var(--text)]"><Icon size={23} className="text-[var(--gold)]" aria-hidden="true"/><span>{label}</span></Link>)}
      <div className="flex min-h-20 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--card)] px-1 py-2 text-center text-xs font-semibold text-[var(--text)]"><FileSearch size={23} className="text-[var(--gold)]" aria-hidden="true"/><span>Tenders & Tickets</span><div className="flex flex-wrap justify-center gap-x-2"><Link href="/tender" prefetch={false} className="underline">Tenders</Link><Link href="/tickets" prefetch={false} className="underline">Tickets</Link></div></div>
    </div>
    <div id="home-unified-panel" className={(expanded?"block":"hidden")+" mt-3 min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 md:block md:p-5"}>
      <div role="group" aria-label="Search categories" className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {tabs.map(({id,label,Icon})=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>choose(id)} className={(mode===id?"border-[var(--gold)] text-[var(--gold)]":"border-[var(--border)] text-[var(--text)]")+" border bg-[var(--card)] flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl px-1 text-center text-xs font-semibold md:text-sm"}><Icon size={17} className="shrink-0" aria-hidden="true"/>{label}</button>)}
      </div>
      {mode==="stays"?<WorldwideStayWidget initialCurrency={currency} onCurrencyChange={setCurrency} fallback={<form action="/home-search" method="get" className="mt-4 grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="mode" value="stays"/>

          <MarketplacePlaceField name="city" label="Destination" field={field} placeholder="Choose a saved destination" extraPlaces={reviewedHotelPlaces} reviewedOnly onPlaceChange={place=>setCountry(place?.countryCode??"")}/>
          <label className={textLabel}>Country<input value={countries.find(item=>item.code===country)?.name??country} readOnly placeholder="Selected automatically" className={field}/></label>
          <label className={textLabel}>Check-in<input type="date" name="checkin" defaultValue={dates.checkin} required className={field}/></label>
          <label className={textLabel}>Check-out<input type="date" name="checkout" defaultValue={dates.checkout} required className={field}/></label>
          <label className={textLabel}>Guests<input type="number" name="adults" min={1} max={20} defaultValue={2} required className={field}/></label>
          <label className={textLabel}>Currency<select name="currency" value={currency} onChange={e=>setCurrency(e.target.value)} className="gth-input min-h-12 w-auto! max-w-40">{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>

        <button type="submit" className="gth-btn-gold min-h-12 rounded-xl px-4 font-semibold">Find rooms</button>
      </form>}/>:<form key={mode} action="/home-search" method="get" className="mt-4 grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(110px,1fr))]">
        <input type="hidden" name="mode" value={mode}/>
        {mode==="flights"&&<>
          <label className={textLabel}>From (airport code)<input name="origin" required maxLength={3} pattern="[A-Za-z]{3}" placeholder="BOM" className={field}/></label>
          <label className={textLabel}>To (airport code)<input name="destination" required maxLength={3} pattern="[A-Za-z]{3}" placeholder="DXB" className={field}/></label>
          <label className={textLabel}>Departure<input type="date" name="departDate" required className={field}/></label>
          <label className={textLabel}>Return (optional)<input type="date" name="returnDate" className={field}/></label>
          <label className={textLabel}>Travellers<input type="number" name="people" min={1} max={8} defaultValue={1} required className={field}/></label>
        </>}
        {mode==="transport"&&<>
          <label className={textLabel}>Service<select name="service" className={field}><option value="train">Train</option><option value="bus">Bus</option><option value="ferry">Ferry</option></select></label>
          <label className={textLabel}>From<input name="from" required maxLength={80} className={field}/></label>
          <label className={textLabel}>To<input name="to" required maxLength={80} className={field}/></label>
          <label className={textLabel}>Date<input type="date" name="date" required className={field}/></label>
          <label className={textLabel}>Travellers<input name="people" type="number" min={1} max={8} defaultValue={1} required className={field}/></label>
        </>}
        {(mode==="estate"||mode==="tenders"||mode==="tickets")&&<label className={textLabel}>{mode==="estate"?"City or property":mode==="tenders"?"Tender keyword or location":"Event, team, city or venue"}<input name="q" required maxLength={100} type="search" className={field}/></label>}
        <button type="submit" className="gth-btn-gold flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold"><Search size={18} aria-hidden="true"/>Search</button>
      </form>}
    </div>
    <div className="mt-3 flex min-w-0 flex-wrap gap-2 text-sm">{[{label:"Tours & activities",href:"/tours"},{label:"Holiday packages",href:"/travel/packages"},{label:"Cruises",href:"/cruises"},{label:"Travel offers",href:"/travel/deals"},{label:"Ferries",href:"/transport?mode=ferry"},{label:"Travel protection",href:"/insurance"}].map(item=><Link key={item.href} href={item.href} prefetch={false} className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--text)]">{item.label}</Link>)}</div>
  </section>;
}
