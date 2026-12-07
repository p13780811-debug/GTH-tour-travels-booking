"use client";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {useSearchParams} from "next/navigation";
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

export default function HotelOptionSelector({currency}:{currency?:string}){
 const current=useSearchParams();
 return <HotelOptionForm key={current.toString()} current={current} currency={currency}/>;
}

function HotelOptionForm({currency,current}:{currency?:string;current:ReturnType<typeof useSearchParams>}){
 const [selection,setSelection]=useState<{city:string;country:string;options:HotelComparisonOption[]}|null>(null);
 const [error,setError]=useState("");
 const [pending,setPending]=useState(false);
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
  active.current?.abort();setPending(false);setSelection(null);setError("");setPlace(value);
 }
 const countryName=place?new Intl.DisplayNames(["en"],{type:"region"}).of(place.countryCode)||place.countryCode:"";
 const occupancies=initial("occupancies");
 const savedParty=reuseGuests&&!!occupancies&&occupancies.length<=1500;
 const defaultCurrency=initial("currency")||currency||"";
 async function compare(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  const params=new URLSearchParams();
  for(const key of ["city","country","checkin","checkout","adults","rooms","currency"]){
   const value=fields.get(key);
   if(typeof value==="string"&&value.trim())params.set(key,value.trim());
  }
  if(savedParty)params.set("occupancies",occupancies);
  setSelection(null);setError("");setPending(true);
  active.current?.abort();
  const controller=new AbortController();
  active.current=controller;
  try{
   const response=await fetch("/api/hotels/options?"+params,{cache:"no-store",signal:controller.signal});
   if(controller.signal.aborted)return;
   if(response.status===400){setError("Check the selected city and any dates or guests.");return;}
   if(!response.ok)throw new Error("Hotel comparison unavailable");
   const data:{options:HotelComparisonOption[]}=await response.json();
   if(!controller.signal.aborted)setSelection({city:params.get("city")||"",country:(params.get("country")||"").toUpperCase(),options:data.options});
  }catch{if(!controller.signal.aborted)setError("Hotel options could not load. Try again or use the booking search above.");}
  finally{if(!controller.signal.aborted)setPending(false);}
 }
 const field="gth-input mt-1 block w-full min-w-0";
 return <section id="compare-hotel-options" aria-labelledby="compare-hotel-heading" className="gth-glass my-5 scroll-mt-24 !overflow-visible rounded-2xl border border-[var(--border)] p-4 sm:p-6">
  <h2 id="compare-hotel-heading" className="text-xl font-semibold">Compare ways to book a stay</h2>
  <p className="mt-2 text-sm text-[var(--text-soft)]">Choose a destination to see supported booking options. These are booking links, not live prices or room availability.</p>
  <form onSubmit={compare} className="mt-4 space-y-4">
   <div className="grid min-w-0 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
    <MarketplacePlaceField name="city" label="City" field={field} initialPlace={initialPlace} initialText={cityHint} onPlaceChange={changePlace}/>
    <label className="min-w-0 text-sm">Country or region<input className={field} value={place?countryName+" ("+place.countryCode+")":""} placeholder="Selected automatically" readOnly aria-live="polite"/></label>
    <label className="min-w-0 text-sm">Currency<select name="currency" className={field} defaultValue={HOTEL_CURRENCY_OPTIONS.some(item=>item.code===defaultCurrency)?defaultCurrency:""}><option value="">Destination default</option>{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>
   </div>
   <details className="rounded-xl border border-[var(--border)] p-3">
    <summary className="cursor-pointer text-sm font-semibold">Add dates and guests (optional)</summary>
    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
     <label className="min-w-0 text-sm">Check-in<input type="date" name="checkin" className={field} defaultValue={initial("checkin")}/></label>
     <label className="min-w-0 text-sm">Check-out<input type="date" name="checkout" className={field} defaultValue={initial("checkout")}/></label>
     {savedParty
      ?<div className="col-span-2 text-sm">Using guest details from your last hotel search. <button type="button" className="underline" onClick={()=>setReuseGuests(false)}>Enter adults and rooms instead</button></div>
      :<><label className="min-w-0 text-sm">Adults<input type="number" name="adults" min={1} max={20} step={1} className={field} defaultValue={initial("adults")}/></label><label className="min-w-0 text-sm">Rooms<input type="number" name="rooms" min={1} max={8} step={1} className={field} defaultValue={initial("rooms")}/></label></>}
    </div>
   </details>
   <button type="submit" disabled={pending} className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold">{pending?"Checking booking options…":"Show booking options"}</button>
  </form>
  {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
  {selection&&<div className="mt-4" aria-live="polite">
   <h3 className="text-base font-semibold">Booking options for {selection.city}, {selection.country}</h3>
   <ul className="mt-3 grid min-w-0 gap-3 sm:grid-cols-3">{selection.options.map(option=><li key={option.id} className="min-w-0 rounded-xl border border-[var(--border)] p-3">
    <a href={option.href} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">{labels[option.id]}<ExternalLink size={14} className="shrink-0" aria-hidden="true"/></a>
    <p className="text-xs leading-5 text-[var(--text-soft)]">{guidance[option.capability]} {option.carriesStay&&"Uses the stay details supplied here where supported."}</p>
   </li>)}</ul>
   <p className="mt-3 text-xs text-[var(--text-soft)]">Booking partners confirm prices, room availability and cancellation terms. GTH PRO may earn commission on qualifying bookings.</p>
  </div>}
 </section>;
}
