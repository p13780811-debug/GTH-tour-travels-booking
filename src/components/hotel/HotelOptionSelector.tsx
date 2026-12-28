"use client";

import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import dynamic from "next/dynamic";
import {useHotelSearchParams,replaceHotelSearchCurrency} from "./useHotelSearchParams";
import HotelCurrencySelector from "./HotelCurrencySelector";
import WorldwideStayWidget,{WorldwideBookingLink} from "./WorldwideStayWidget";
import {HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";
import {HOTEL_DESTINATIONS,findHotelDestination} from "@/lib/travel/hotel-reviewed-destinations";
const reviewedHotelPlaces=HOTEL_DESTINATIONS.map(([name,countryCode])=>({name,countryCode}));
import {tripRegionHotelHref} from "@/lib/travel/trip-direct-affiliate";
import {tripHotelComparisonHref} from "@/lib/travel/hotel-trip-comparison";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
import {localMarketplacePlaces,type MarketplacePlace} from "@/lib/travel/marketplace-places";
import {hotelCurrency} from "@/lib/travel/hotel-currency";
import type {HotelComparisonOption} from "@/lib/travel/hotel-comparison";

const HotelProfileResults=dynamic(()=>import("./HotelProfileResults"),{ssr:false});

export default function HotelOptionSelector({currency,embedded=false,profileMode=false,marketplaceMode=false}:{currency?:string;embedded?:boolean;profileMode?:boolean;marketplaceMode?:boolean}){
 const current=useHotelSearchParams();
 // A currency preference changes the target, not the selected city or dates.
 const stayKey=new URLSearchParams(current.toString());stayKey.delete("currency");
 return <HotelOptionForm key={stayKey.toString()} current={current} currency={currency} embedded={embedded} profileMode={profileMode} marketplaceMode={marketplaceMode}/>;
}

function HotelOptionForm({currency,current,embedded,profileMode,marketplaceMode}:{currency?:string;current:URLSearchParams;embedded:boolean;profileMode:boolean;marketplaceMode:boolean}){
 const [profileQuery,setProfileQuery]=useState("");
 const [worldwideMode,setWorldwideMode]=useState(!profileMode);
 const [sdkUnavailable,setSdkUnavailable]=useState(false);
 const handleSdkUnavailable=useCallback(()=>{setSdkUnavailable(true);setWorldwideMode(false);},[]);
 const formRef=useRef<HTMLFormElement>(null);
 const [selection,setSelection]=useState<{city:string;signature:string}|null>(null);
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
  active.current?.abort();active.current=null;setPending(false);setSelection(null);setDirectFallback(false);setComparisonFallback(false);setError("");setProfileQuery("");setPlace(value);
 }
 const countryName=place?new Intl.DisplayNames(["en"],{type:"region"}).of(place.countryCode)||place.countryCode:"";
 const occupancies=initial("occupancies");
 const savedParty=reuseGuests&&!!occupancies&&occupancies.length<=1500;
 const region=place&&tripRegionHotelHref(place.name,place.countryCode);
 const defaultCurrency=currency||initial("currency")||"INR";
 function compare(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const action=(event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
  if(action!=="trip"&&profileMode){browseProfiles();return;}
  if(action!=="trip"&&place&&!findHotelDestination(place.name,place.countryCode)){if(!sdkUnavailable)setWorldwideMode(true);setDirectFallback(true);setSelection({city:place.name,signature:""});return;}
  void runComparison(event.currentTarget,action==="trip"?"trip":"direct");
 }
 async function runComparison(form:HTMLFormElement,action:"direct"|"trip"){
  const direct=action!=="trip";
  const fields=new FormData(form);
  const params=new URLSearchParams();
  for(const key of ["city","country","checkin","checkout","adults","rooms","currency"]){
   const value=fields.get(key);
   if(typeof value==="string"&&value.trim())params.set(key,value.trim());
  }
  if(savedParty){params.delete("adults");params.delete("rooms");params.set("occupancies",occupancies);}
  // Explicit hotel workspace searches opt into the reviewed owner catalogue.
  params.set("catalogue","1");
  const signature=params.toString();
  setProfileQuery("");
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
   if(!direct){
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
    // An unmapped native directory record has no supplier Place ID.
    // Never perform a second-click generic booking redirect.
    setDirectFallback(true);
    if(!sdkUnavailable)setWorldwideMode(true);
   }
   setSelection({city:params.get("city")||"",signature});
  }catch{if(active.current===controller){setError(controller.signal.aborted?"Hotel search timed out. Please try again.":"Hotel search could not load. Please try again.");}}
  finally{window.clearTimeout(timeout);if(active.current===controller)setPending(false);}
 }
 function browseProfiles(){
  const form=formRef.current;if(!form||!form.reportValidity())return;
  const fields=new FormData(form),params=new URLSearchParams();
  for(const key of ["city","country","checkin","checkout","adults","rooms","currency"]){const value=fields.get(key);if(typeof value==="string"&&value.trim())params.set(key,value.trim());}
  if(savedParty){params.delete("adults");params.delete("rooms");params.set("occupancies",occupancies);}
  // Explicit hotel workspace searches opt into the reviewed owner catalogue.
  params.set("catalogue","1");
  active.current?.abort();active.current=null;setPending(false);setSelection(null);setError("");setDirectFallback(false);setComparisonFallback(false);setProfileQuery(params.toString());
 }
 const field="gth-input mt-1 block w-full min-w-0";
 return <section id="compare-hotel-options" data-gth-hotel-search-form="true" aria-labelledby={embedded?"hotel-booking-heading":"compare-hotel-heading"} className={embedded?"min-w-0 scroll-mt-24":"gth-glass my-5 scroll-mt-24 !overflow-visible rounded-2xl border border-[var(--border)] p-4 sm:p-6"}>
  {!embedded&&<h2 id="compare-hotel-heading" className="text-xl font-semibold">Find your next stay</h2>}
  <p className="sr-only">These are booking links, not live prices or room availability.</p>
  {worldwideMode&&<WorldwideStayWidget initialMode="worldwide" initialCurrency={hotelCurrency(defaultCurrency)} onCurrencyChange={replaceHotelSearchCurrency} comparison={()=>setWorldwideMode(false)} onUnavailable={handleSdkUnavailable} fallback={null}/>}
  <button type="button" aria-expanded={worldwideMode} className="mt-2 text-sm underline underline-offset-4" onClick={()=>{setSdkUnavailable(false);setWorldwideMode(v=>!v);}}>{worldwideMode?"Browse hotels and compare stays":"Return to worldwide hotel search"}</button>
  {!worldwideMode&&sdkUnavailable&&<div className="mt-2 space-y-2">{sdkUnavailable&&<p role="status" className="text-sm text-[var(--text-soft)]">Worldwide search could not load. Open the booking site to search any supported destination, or use the saved destinations below.</p>}<WorldwideBookingLink currency={hotelCurrency(defaultCurrency)} primary={sdkUnavailable}/></div>}
  <form ref={formRef} hidden={worldwideMode} onSubmit={compare} onChangeCapture={()=>{setProfileQuery("");active.current?.abort();active.current=null;setPending(false);setSelection(null);setDirectFallback(false);setComparisonFallback(false);setError("");}} className="mt-2 space-y-3">
   <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr]">
    <div className="col-span-2 min-w-0 sm:col-span-1"><MarketplacePlaceField name="city" label="City" field={field} initialPlace={initialPlace} initialText={cityHint} extraPlaces={reviewedHotelPlaces} onPlaceChange={changePlace}/></div>
    <label className="min-w-0 text-sm">Country or region<input className={field} value={place?countryName+" ("+place.countryCode+")":""} placeholder="Selected automatically" readOnly aria-live="polite"/></label>
    <HotelCurrencySelector value={hotelCurrency(defaultCurrency)} onChange={replaceHotelSearchCurrency} fieldClass={field}/>
   </div>
   <fieldset className="min-w-0">
    <legend className="text-xs font-semibold">Dates and guests</legend>
    <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
     <label className="min-w-0 text-sm">Check-in<input type="date" name="checkin" required className={field} defaultValue={initial("checkin")}/></label>
     <label className="min-w-0 text-sm">Check-out<input type="date" name="checkout" required className={field} defaultValue={initial("checkout")}/></label>
     {savedParty
      ?<div className="col-span-2 text-sm">Using guest details from your last hotel search. <button type="button" className="underline" onClick={()=>setReuseGuests(false)}>Enter adults and rooms instead</button></div>
      :<><label className="min-w-0 text-sm">Adults<input type="number" name="adults" required min={1} max={20} step={1} className={field} defaultValue={initial("adults")||"2"}/></label><label className="min-w-0 text-sm">Rooms<input type="number" name="rooms" required min={1} max={8} step={1} className={field} defaultValue={initial("rooms")||"1"}/></label></>}
    </div>
   </fieldset>
   <p className="text-xs text-[var(--text-soft)]">Compare hotels opens Trip.com for the selected city.</p>
   <div className="grid grid-cols-2 gap-2">
    <button type="submit" value="direct" disabled={pending} className="gth-btn-gold inline-flex min-h-12 min-w-0 items-center justify-center rounded-xl px-2 text-sm font-semibold">{profileMode?"Explore hotel profiles":"Find rooms"}</button>
    <button type="submit" title="Compare on Trip.com" value="trip" disabled={pending} className="gth-btn inline-flex min-h-12 min-w-0 items-center justify-center rounded-xl px-2 text-sm font-semibold">Compare hotels</button>
   </div>
   {!profileMode&&<button type="button" disabled={pending} onClick={browseProfiles} className={(marketplaceMode?"gth-btn-gold":"gth-btn")+" min-h-11 w-full px-3 text-sm font-semibold"}>{marketplaceMode?"Search hotels":"Explore hotel profiles"}</button>}
  </form>
  {profileQuery&&<HotelProfileResults key={profileQuery} query={profileQuery}/>}
  {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
  {pending&&<p role="status" className="mt-2 text-xs text-[var(--text-soft)]">Checking your selected stay…</p>}
  {selection&&comparisonFallback&&region&&<a href={region} className="mt-3 block underline" rel="sponsored noopener noreferrer">Browse {selection.city} on Trip.com and choose dates and guests there</a>}
  {selection&&comparisonFallback&&!region&&<p role="status" className="mt-3 text-sm text-[var(--text-soft)]">An exact comparison is not verified for this destination or guest party. Use Find rooms without changing your dates or guests.</p>}
  {selection&&directFallback&&<p role="status" className="mt-3 text-sm text-[var(--text-soft)]">Choose “Search stays worldwide” and select {selection.city} to see rooms.</p>}
 </section>;
}
