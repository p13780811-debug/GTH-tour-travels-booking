"use client";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {useHotelSearchParams} from "./useHotelSearchParams";
import {HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";
import {tripHotelComparisonHref} from "@/lib/travel/hotel-trip-comparison";
import {ExternalLink} from "lucide-react";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
import {localMarketplacePlaces,type MarketplacePlace} from "@/lib/travel/marketplace-places";
import {HOTEL_CURRENCY_OPTIONS} from "@/lib/travel/hotel-currency";
import type {HotelComparisonOption} from "@/lib/travel/hotel-comparison";

const labels={
 primary:"GTH Worldwide Booking",
 "city-network":"GTH City Hotel Network",
 "market-network":"GTH Regional Hotel Network",
} as const;
const guidance={
 "city-search":"Opens a destination-specific hotel search.",
 "destination-picker":"Opens the booking site. Select your destination there.",
 "city-browse":"Opens the hotel section for this exact city. Set dates, guests and currency on the booking site.",
 "hosted-market-search":"Opens a general hotel search. Destination, dates, guests and currency are not prefilled.",
} as const;

export default function HotelOptionSelector({currency,embedded=false}:{currency?:string;embedded?:boolean}){
 const current=useHotelSearchParams();
 return <HotelOptionForm key={current.toString()} current={current} currency={currency} embedded={embedded}/>;
}

function HotelOptionForm({currency,current,embedded}:{currency?:string;current:URLSearchParams;embedded:boolean}){
 const [selection,setSelection]=useState<{city:string;country:string;options:HotelComparisonOption[]}|null>(null);
 const [error,setError]=useState("");
 const [pending,setPending]=useState(false);
 const [directFallback,setDirectFallback]=useState(false);
 const [comparisonFallback,setComparisonFallback]=useState(false);
 const [reuseGuests,setReuseGuests]=useState(true);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>()=>active.current?.abort(),[]);
 function initial(key:string){
  return current.getAll(key).length===1?(current.get(key)||""):"";
 }
 const cityHint=initial("city")||initial("destination");
 const countryHint=initial("country").toUpperCase();
 const matches=localMarketplacePlaces(cityHint,false).filter(place=>place.name.toLowerCase()===cityHint.toLowerCase()&&(!countryHint||place.countryCode===countryHint));
 const initialPlace:MarketplacePlace|undefined=cityHint&&/^[A-Z]{2}$/.test(countryHint)?{name:cityHint,countryCode:countryHint}:matches.length===1?matches[0]:undefined;
 const [place,setPlace]=useState<MarketplacePlace|null>(initialPlace??null);
 function changePlace(value:MarketplacePlace|null){
  active.current?.abort();active.current=null;setPending(false);setSelection(null);setDirectFallback(false);setComparisonFallback(false);setError("");setPlace(value);
 }
 const countryName=place?new Intl.DisplayNames(["en"],{type:"region"}).of(place.countryCode)||place.countryCode:"";
 const occupancies=initial("occupancies");
 const savedParty=reuseGuests&&!!occupancies&&occupancies.length<=1500;
 const defaultCurrency=currency||initial("currency")||"";
 async function compare(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const action=(event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
  const direct=action==="direct";
  const fields=new FormData(event.currentTarget);
  const params=new URLSearchParams();
  for(const key of ["city","country","checkin","checkout","adults","rooms","currency"]){
   const value=fields.get(key);
   if(typeof value==="string"&&value.trim())params.set(key,value.trim());
  }
  if(savedParty){params.delete("adults");params.delete("rooms");params.set("occupancies",occupancies);}
  setSelection(null);setDirectFallback(false);setComparisonFallback(false);setError("");setPending(true);
  active.current?.abort();
  const controller=new AbortController();
  active.current=controller;
  const timeout=window.setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch("/api/hotels/options?"+params,{cache:"no-store",signal:controller.signal});
   if(controller.signal.aborted)return;
   if(response.status===400){setError("Check the selected city and any dates or guests.");return;}
   if(!response.ok)throw new Error("Hotel comparison unavailable");
   const data:{options:HotelComparisonOption[]}=await response.json();
   if(controller.signal.aborted)return;
   if(!Array.isArray(data.options))throw Error("Invalid booking options");
   if(action==="trip"){
    const primary=data.options.find(option=>option.id==="primary");
    const trip=primary&&tripHotelComparisonHref(params,primary.href);
    if(trip){window.location.assign(trip);return;}
    setComparisonFallback(true);
   }
   if(direct){
    const primary=data.options.find(option=>option.id==="primary");
    if(!primary)throw Error("Primary booking unavailable");
    const url=new URL(primary.href);
    if(url.origin!==HOTEL_BOOKING_ORIGIN||url.username||url.password||url.hash||
      (primary.capability==="city-search"?url.pathname!=="/hotels":primary.capability!=="destination-picker"||url.pathname!=="/"))
     throw Error("Unexpected booking target");
    if(primary.capability==="city-search"){window.location.assign(url.href);return;}
    // No reviewed Place ID: never present a generic supplier homepage as
    // exact city results. Keep the selected city visible before handoff.
    setDirectFallback(true);
   }
   setSelection({city:params.get("city")||"",country:(params.get("country")||"").toUpperCase(),options:data.options});
  }catch{if(active.current===controller){setError(controller.signal.aborted?"Hotel search timed out. Please try again.":"Hotel options could not load. Try again or use the booking search above.");}}
  finally{window.clearTimeout(timeout);if(active.current===controller)setPending(false);}
 }
 const field="gth-input mt-1 block w-full min-w-0";
 return <section id="compare-hotel-options" aria-labelledby="compare-hotel-heading" className={embedded?"my-4 scroll-mt-24 min-w-0 border-t border-[var(--border)] pt-4":"gth-glass my-5 scroll-mt-24 !overflow-visible rounded-2xl border border-[var(--border)] p-4 sm:p-6"}>
  <h2 id="compare-hotel-heading" className="text-xl font-semibold">Compare ways to book a stay</h2>
  <p className="mt-2 text-sm text-[var(--text-soft)]">Choose your destination, dates and guests once. Find rooms or compare hotels for the same stay. These are booking links, not live prices or room availability.</p>
  <form onSubmit={compare} onChangeCapture={()=>{active.current?.abort();active.current=null;setPending(false);setSelection(null);setDirectFallback(false);setComparisonFallback(false);setError("");}} className="mt-4 space-y-4">
   <div className="grid min-w-0 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
    <MarketplacePlaceField name="city" label="City" field={field} initialPlace={initialPlace} initialText={cityHint} onPlaceChange={changePlace}/>
    <label className="min-w-0 text-sm">Country or region<input className={field} value={place?countryName+" ("+place.countryCode+")":""} placeholder="Selected automatically" readOnly aria-live="polite"/></label>
    <label className="min-w-0 text-sm">Currency<select name="currency" className={field} defaultValue={HOTEL_CURRENCY_OPTIONS.some(item=>item.code===defaultCurrency)?defaultCurrency:""}><option value="">Destination default</option>{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>
   </div>
   <details open className="rounded-xl border border-[var(--border)] p-3">
    <summary className="cursor-pointer text-sm font-semibold">Dates and guests</summary>
    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
     <label className="min-w-0 text-sm">Check-in<input type="date" name="checkin" className={field} defaultValue={initial("checkin")}/></label>
     <label className="min-w-0 text-sm">Check-out<input type="date" name="checkout" className={field} defaultValue={initial("checkout")}/></label>
     {savedParty
      ?<div className="col-span-2 text-sm">Using guest details from your last hotel search. <button type="button" className="underline" onClick={()=>setReuseGuests(false)}>Enter adults and rooms instead</button></div>
      :<><label className="min-w-0 text-sm">Adults<input type="number" name="adults" min={1} max={20} step={1} className={field} defaultValue={initial("adults")||"2"}/></label><label className="min-w-0 text-sm">Rooms<input type="number" name="rooms" min={1} max={8} step={1} className={field} defaultValue={initial("rooms")||"1"}/></label></>}
    </div>
   </details>
   <div className="flex flex-wrap gap-2">
    <button type="submit" value="direct" disabled={pending} className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold">Find rooms for selected stay</button>
    <button type="submit" value="trip" disabled={pending} className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold">Compare hotels</button>
    <button type="submit" value="compare" disabled={pending} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline">{pending?"Checking booking options…":"Show booking options"}</button>
   </div>
  </form>
  {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
  {selection&&<div className="mt-4" aria-live="polite">
   <h3 className="text-base font-semibold">Booking options for {selection.city}, {selection.country}</h3>
   {comparisonFallback&&<p role="status" className="mt-2 text-sm text-[var(--text-soft)]">A matching comparison link is not available for this destination, dates or room party. Use the supported booking options below; confirm the stay on the booking site.</p>}
   {directFallback&&<p role="status" className="mt-2 text-sm text-[var(--text-soft)]">Choose {selection.city} on the worldwide booking site. Exact city results are not available through a reviewed direct link; confirm your stay details there.</p>}
   <ul className="mt-3 grid min-w-0 gap-3 sm:grid-cols-3">{selection.options.map(option=><li key={option.id} className="min-w-0 rounded-xl border border-[var(--border)] p-3">
    <a href={option.href} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">{labels[option.id]}<ExternalLink size={14} className="shrink-0" aria-hidden="true"/></a>
    <p className="text-xs leading-5 text-[var(--text-soft)]">{guidance[option.capability]} {option.carriesStay&&"Uses the stay details supplied here where supported."}</p>
   </li>)}</ul>
   <p className="mt-3 text-xs text-[var(--text-soft)]">Booking partners confirm prices, room availability and cancellation terms. GTH PRO may earn commission on qualifying bookings.</p>
  </div>}
 </section>;
}
