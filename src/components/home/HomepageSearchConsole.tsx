"use client";

import {useTrip} from "./TripContext";
import {gateway,readTrip,stayHref,type Trip} from "./trip";
import {useEffect,useRef,useState} from "react";
import {Hotel, Plane, Route, Building2, FileSearch, Ticket, Search} from "lucide-react";
import Link from "next/link";
import styles from "./FlagshipHome.module.css";
import type {HomepageMode} from "./homepageVisuals";
import HomepageKeywordField from "./HomepageKeywordField";
import WorldwideStayWidget from "@/components/hotel/WorldwideStayWidget";
import {tripRegionHotelHref} from "@/lib/travel/trip-direct-affiliate";
import {tripHotelComparisonHref} from "@/lib/travel/hotel-trip-comparison";
import {resolveReviewedHotelRoute,HOTEL_DESTINATIONS} from "@/lib/travel/hotel-reviewed-destinations";
import {resolveHotelDates} from "@/lib/travel/hotel-routing";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
function compareStay(stay:Trip){
  const route=resolveReviewedHotelRoute({destination:stay.city,countryCode:stay.country,
    checkIn:stay.checkin,checkOut:stay.checkout,adults:stay.adults,rooms:stay.rooms,currency:stay.currency});
  return route.status==="ready"?tripHotelComparisonHref(new URLSearchParams(stay),route.url):null;
}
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
  const {trip,save}=useTrip();
  const [country,setCountry]=useState("");
  const [invalid,setInvalid]=useState(false);
  const [noComparison,setNoComparison]=useState(false);
  const [region,setRegion]=useState<string|null>(null);
  const [currency,setCurrency]=useState("INR");
  useEffect(()=>{
    setCountry(trip?.country??"");
    setCurrency(trip?.currency??"INR");
  },[trip]);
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
  const comparisonHref=trip&&compareStay({...trip,currency});
  const dates=trip||resolveHotelDates(undefined,undefined);
  return <section aria-label="Unified marketplace search" className={styles.dockSurface}>
    <button type="button" aria-controls="home-stays-panel" onClick={openStay} className={styles.dockTrigger+" gth-glass mb-2 flex min-h-12 w-full items-center gap-3 rounded-full border px-4 text-left text-base font-semibold md:hidden"}>
      <Search size={19} aria-hidden="true"/><span>Where would you like to go?</span>
    </button>
    <div id="home-unified-panel" className="min-w-0">
      <div role="group" aria-label="Search categories" className={styles.dockTabs}>
        {tabs.map(({id,label,Icon})=>id==="flights"||id==="transport"?
          <Link key={id} href={id==="flights"?"/flights":"/transport"} prefetch={false}><Icon size={18} aria-hidden="true"/>{label}</Link>:
          <button key={id} type="button" aria-pressed={mode===id} onClick={()=>onModeChange(id)}><Icon size={18} aria-hidden="true"/>{label}</button>)}
      </div>
      <div id="home-stays-panel" ref={stayPanel} tabIndex={-1} hidden={mode!=="stays"}><WorldwideStayWidget comparison={trip&&comparisonHref?{href:comparisonHref,city:trip.city}:true} initialCurrency={currency} onCurrencyChange={setCurrency} fallback={<form onChange={()=>{setInvalid(false);setNoComparison(false);setRegion(null);}} key={trip?new URLSearchParams(trip).toString():"empty"} onSubmit={event=>{
        const data=new FormData(event.currentTarget);
        const params=new URLSearchParams();
        for(const key of ["city","country","adults","rooms","checkin","checkout","currency"])params.set(key,String(data.get(key)));
        const airport=gateway(params.get("city")!,params.get("country")!);
        if(airport)params.set("airport",airport.code);
        event.preventDefault();
        const selected=readTrip(params);
        if((event.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="trip"){
          if(!selected){setInvalid(true);return;}
          const target=compareStay(selected);
          if(!target){setRegion(tripRegionHotelHref(selected.city,selected.country));setNoComparison(true);return;}
          if(save(params))window.location.assign(target);
          return;
        }
        const href=selected&&stayHref(selected);
        if(!href||!save(params)){setInvalid(true);return;}
        window.location.assign(href);
      }} action="/home-search" method="get" className="mt-3 grid min-w-0 grid-cols-2 items-end gap-2 lg:grid-cols-6">
        <input type="hidden" name="mode" value="stays"/>

          <MarketplacePlaceField initialPlace={trip?{name:trip.city,countryCode:trip.country}:undefined} name="city" label="Destination" field={field} placeholder="Choose a saved destination" extraPlaces={reviewedHotelPlaces} reviewedOnly onPlaceChange={place=>setCountry(place?.countryCode??"")}/>
          <label className={textLabel}>Country<input value={countries.find(item=>item.code===country)?.name??country} readOnly placeholder="Selected automatically" className={field}/></label>
          <label className={textLabel}>Check-in<input type="date" name="checkin" defaultValue={dates.checkin} required className={field}/></label>
          <label className={textLabel}>Check-out<input type="date" name="checkout" defaultValue={dates.checkout} required className={field}/></label>
          <label className={textLabel}>Guests<input type="number" name="adults" min={1} max={20} defaultValue={trip?.adults||2} required className={field}/></label>
          <label className={textLabel}>Rooms<input type="number" name="rooms" min={1} max={8} defaultValue={trip?.rooms||1} required className={field}/></label>
          {invalid&&<p role="alert">Choose a saved destination, valid dates and at least one adult per room.</p>}
          <label className={textLabel}>Currency<select name="currency" value={currency} onChange={e=>setCurrency(e.target.value)} className="gth-input min-h-12 w-auto! max-w-40">{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>

        <div className="col-span-2 grid grid-cols-2 gap-2 lg:col-span-6">
          <button type="submit" className="gth-btn-gold min-w-0 px-2">Find rooms</button>
          <button type="submit" value="trip" className="gth-btn min-w-0 px-2">Compare on Trip.com</button>
        </div>
        {region&&<a className="col-span-full underline" rel="sponsored noopener noreferrer" href={region}>Browse this region on Trip.com and choose dates and guests there</a>}
        {noComparison&&!region&&<p role="status" className="col-span-full text-sm">Trip.com comparison is unavailable for this destination or room selection. Choose Find rooms to keep your stay details.</p>}
      </form>}/></div>{(mode==="estate"||mode==="tenders"||mode==="tickets")&&<form key={mode} action="/home-search" method="get" className="mt-3 grid min-w-0 grid-cols-2 items-end gap-2 lg:grid-cols-[repeat(auto-fit,minmax(110px,1fr))]">
        <input type="hidden" name="mode" value={mode}/>
        {(mode==="estate"||mode==="tenders"||mode==="tickets")&&<div className="col-span-2 min-w-0 lg:col-span-1"><HomepageKeywordField key={mode} label={mode==="estate"?"City or property":mode==="tenders"?"Tender keyword or location":"Event, team, city or venue"} field={field}/></div>}
        <button type="submit" className={styles.marketGold+" gth-master-home col-span-2 lg:col-span-1"}><Search size={18} aria-hidden="true"/>Search</button>
      </form>}
    </div>
    <div className="mt-2 flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-sm">{[{label:"Trains",href:"/train"},{label:"Buses",href:"/bus"},{label:"Ferries",href:"/ferry"},{label:"Airport transfers",href:"/transfers"},{label:"Car rentals",href:"/cars"},{label:"Tours & activities",href:"/tours"},{label:"Holiday packages",href:"/travel/packages"},{label:"Cruises",href:"/cruises"},{label:"Travel offers",href:"/travel/deals"},{label:"Travel protection",href:"/insurance"}].map(item=><Link key={item.href} href={item.href} prefetch={false} className="inline-flex min-h-12 items-center text-xs font-semibold text-[var(--text)] underline">{item.label}</Link>)}</div>
  </section>;
}
