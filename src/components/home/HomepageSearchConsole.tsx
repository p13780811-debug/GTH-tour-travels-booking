"use client";

import {useEffect,useRef,useState} from "react";
import {Hotel, Plane, Route, Building2, FileSearch, Ticket, Search} from "lucide-react";
import Link from "next/link";
import styles from "./FlagshipHome.module.css";
import type {HomepageMode} from "./homepageVisuals";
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
const field = "mt-1 block min-h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-base text-[var(--text)]";
const textLabel = "block min-w-0 text-sm font-semibold text-[var(--text)]";

export default function HomepageSearchConsole({countries,mode,onModeChange}:{countries:readonly {code:string;name:string}[];mode:HomepageMode;onModeChange:(mode:HomepageMode)=>void}){
  const [country,setCountry]=useState("");
  const [currency,setCurrency]=useState("INR");
  const stayPanel=useRef<HTMLDivElement>(null);
  const focusStay=useRef(false);
  // Reopen the existing booking panel; do not remount the hosted widget or reset its inputs.
  const openStay=()=>{
    focusStay.current=mode!=="stays";
    onModeChange("stays");
    if(mode==="stays")stayPanel.current?.focus();
  };
  useEffect(()=>{
    if(mode==="stays"&&focusStay.current){focusStay.current=false;stayPanel.current?.focus();}
  },[mode]);
  const dates=resolveHotelDates(undefined,undefined);
  return <section aria-label="Unified marketplace search" className={"gth-glass-strong "+styles.dockSurface}>
    <button type="button" aria-controls="home-stays-panel" onClick={openStay} className="gth-glass mb-2 flex min-h-12 w-full items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-left text-base font-semibold text-[var(--text)] md:hidden">
      <Search size={19} aria-hidden="true"/><span>Where would you like to go?</span>
    </button>
    <div id="home-unified-panel" className="min-w-0">
      <div role="group" aria-label="Search categories" className={styles.dockTabs}>
        {tabs.map(({id,label,Icon})=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>onModeChange(id)}><Icon size={18} aria-hidden="true"/>{label}</button>)}
      </div>
      <div id="home-stays-panel" ref={stayPanel} tabIndex={-1} hidden={mode!=="stays"}><WorldwideStayWidget initialCurrency={currency} onCurrencyChange={setCurrency} fallback={<form action="/home-search" method="get" className="mt-3 grid min-w-0 grid-cols-2 items-end gap-2 lg:grid-cols-6">
        <input type="hidden" name="mode" value="stays"/>

          <MarketplacePlaceField name="city" label="Destination" field={field} placeholder="Choose a saved destination" extraPlaces={reviewedHotelPlaces} reviewedOnly onPlaceChange={place=>setCountry(place?.countryCode??"")}/>
          <label className={textLabel}>Country<input value={countries.find(item=>item.code===country)?.name??country} readOnly placeholder="Selected automatically" className={field}/></label>
          <label className={textLabel}>Check-in<input type="date" name="checkin" defaultValue={dates.checkin} required className={field}/></label>
          <label className={textLabel}>Check-out<input type="date" name="checkout" defaultValue={dates.checkout} required className={field}/></label>
          <label className={textLabel}>Guests<input type="number" name="adults" min={1} max={20} defaultValue={2} required className={field}/></label>
          <label className={textLabel}>Currency<select name="currency" value={currency} onChange={e=>setCurrency(e.target.value)} className="gth-input min-h-12 w-auto! max-w-40">{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>

        <button type="submit" className={styles.marketGold+" col-span-2 lg:col-span-6"}>Find rooms</button>
      </form>}/></div>{mode!=="stays"&&<form key={mode} action="/home-search" method="get" className="mt-3 grid min-w-0 grid-cols-2 items-end gap-2 lg:grid-cols-[repeat(auto-fit,minmax(110px,1fr))]">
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
        {(mode==="estate"||mode==="tenders"||mode==="tickets")&&<label className={textLabel+" col-span-2 lg:col-span-1"}>{mode==="estate"?"City or property":mode==="tenders"?"Tender keyword or location":"Event, team, city or venue"}<input name="q" required maxLength={100} type="search" className={field}/></label>}
        <button type="submit" className={styles.marketGold+" col-span-2 lg:col-span-1"}><Search size={18} aria-hidden="true"/>Search</button>
      </form>}
    </div>
    <div className="mt-2 flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-sm">{[{label:"Tours & activities",href:"/tours"},{label:"Holiday packages",href:"/travel/packages"},{label:"Cruises",href:"/cruises"},{label:"Travel offers",href:"/travel/deals"},{label:"Ferries",href:"/transport?mode=ferry"},{label:"Travel protection",href:"/insurance"}].map(item=><Link key={item.href} href={item.href} prefetch={false} className="inline-flex min-h-12 items-center text-xs font-semibold text-[var(--text)] underline">{item.label}</Link>)}</div>
  </section>;
}
