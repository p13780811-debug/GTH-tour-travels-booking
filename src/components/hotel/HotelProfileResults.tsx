"use client";
import {useEffect,useMemo,useState} from "react";
import Image from "next/image";


import HotelPropertyImage from "./HotelPropertyImage";
import {HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";
import {tripHotelComparisonHref} from "@/lib/travel/hotel-trip-comparison";

import type {HotelProfileCard} from "@/lib/travel/hotel-profile-cards";
import {destinationServicePhoto} from "@/lib/destinations/service-visuals";

type Result={city:string;country:string;items:HotelProfileCard[];stale:boolean;primaryHref:string;exactCity:boolean;unavailable?:boolean};
function safeTarget(value:string,id?:string){
 try{const u=new URL(value);return u.origin===HOTEL_BOOKING_ORIGIN&&!u.username&&!u.password&&!u.hash&&(id? /^lp[0-9a-f]{5,32}$/.test(id)&&u.pathname==="/hotels/"+id:u.pathname==="/"||u.pathname==="/hotels");}catch{return false;}
}
const field="gth-input block min-w-0 w-full";
const action="gth-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
function RelatedServices({city,country,currency}:{city:string;country:string;currency:string}){
 const area=city+", "+country;
 const countryName=new Intl.DisplayNames(["en"],{type:"region"}).of(country)||country;
 const destination=city+" "+countryName;
 const partner=(kind:string)=>"/api/travel/partner-search?"+new URLSearchParams({kind,destination});
 const transport=(mode:string)=>"/transport?"+new URLSearchParams({mode,to:area,currency,view:"marketplace"})+"#transport-workspace";
 const tours="/tours?"+new URLSearchParams({city,country});
 const flights="/travel?"+new URLSearchParams({travelMode:"flights",tripCity:city,tripCountry:country,tripCurrency:currency})+"#travel-search";
 const items=[
  {title:"Flights",category:"flights" as const,href:flights},
  {title:"Tours & sightseeing",category:"tours" as const,href:tours,partner:partner("tours")},
  {title:"Activities & attractions",category:"activities" as const,href:tours,partner:partner("activities")},
  {title:"Airport transfers",category:"transfers" as const,href:transport("transfer"),partner:partner("transfers")},
  {title:"Car rentals",category:"cars" as const,href:transport("cars"),partner:partner("cars")},
  {title:"Trains",category:"train" as const,href:transport("train")},
  {title:"Buses",category:"bus" as const,href:transport("bus")},
  {title:"Travel protection",category:"insurance" as const,href:"/insurance"},
 ];
 // Keep existing service imagery without importing the full media manifest.
 const seen=new Set<string>();
 const visualItems=items.map(item=>{const photo=destinationServicePhoto(item.category);if(seen.has(photo))return {...item,photo:null};seen.add(photo);return {...item,photo};});
 return <section aria-labelledby="hotel-related-services-title" className="space-y-3 border-t border-[var(--border)] pt-5">
  <h3 id="hotel-related-services-title" className="text-xl font-semibold">Complete your trip in {city}</h3>
  <p className="text-xs text-[var(--text-soft)]">Category illustrations; confirm details with the provider.</p>
  <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">{visualItems.map(item=><article key={item.title} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
   {item.photo&&<Image src={item.photo} alt={item.title+" — category illustration"} width={320} height={200} unoptimized className="aspect-[16/10] w-full object-cover"/>}
   <div className="flex flex-1 flex-col gap-2 p-3"><h4 className="text-sm font-semibold">{item.title}</h4>
    <a href={item.href} className={action}>Explore options</a>
    {"partner" in item&&item.partner&&<a href={item.partner} target="_blank" rel="noopener noreferrer sponsored" className={action}>Search with provider ↗</a>}
   </div>
  </article>)}</div>
 </section>;
}
export default function HotelProfileResults({query}:{query:string}){
 const [data,setData]=useState<Result|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0);
 const [name,setName]=useState(""),[stars,setStars]=useState("all"),[sort,setSort]=useState("recommended"),[limit,setLimit]=useState(6);
 useEffect(()=>{
  const controller=new AbortController();const timer=window.setTimeout(()=>controller.abort(),12000);let active=true;
  setLoading(true);setError(false);setData(null);
  void fetch("/api/hotels/profiles",{method:"POST",body:query,headers:{"Content-Type":"application/x-www-form-urlencoded"},cache:"no-store",signal:controller.signal})
   .then(async response=>{if(!response.ok)throw Error();const result=await response.json() as Result;if(!Array.isArray(result.items)||typeof result.city!=="string"||!result.city||!/^[A-Z]{2}$/.test(result.country)||!safeTarget(result.primaryHref))throw Error();if(active)setData(result);})
   .catch(()=>{if(active)setError(true);}).finally(()=>{window.clearTimeout(timer);if(active)setLoading(false);});
  return()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[query,attempt]);
 const params=new URLSearchParams(query);
 const filtered=useMemo(()=>{
  const needle=name.trim().toLocaleLowerCase("en");
  const list=(data?.items??[]).filter(item=>safeTarget(item.href,item.id)&&(stars==="all"||String(item.stars)===stars)&&(!needle||(item.name+" "+item.address).toLocaleLowerCase("en").includes(needle)));
  if(sort==="name")list.sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==="stars")list.sort((a,b)=>(b.stars??0)-(a.stars??0));
  return list;
 },[data,name,stars,sort]);
 const trip=data?tripHotelComparisonHref(params,data.primaryHref):null;
 return <section aria-label="Destination hotel marketplace" data-gth-hotel-marketplace-results="true" className="mt-5 min-w-0 space-y-4">
  {loading&&<p role="status" className="text-sm">Loading destination property profiles…</p>}
  {error&&<div role="alert" className="space-y-2 rounded-xl border border-[var(--border)] p-3"><p className="text-sm">Hotel profiles could not be checked. Your selected search is still available above.</p><button type="button" className={action} onClick={()=>setAttempt(n=>n+1)}>Try again</button></div>}
  {data&&<>
   <div className="flex flex-wrap justify-between gap-3">
    <div><h3 className="text-xl font-semibold">Hotels in {data.city}, {data.country}</h3><p className="mt-1 text-xs text-[var(--text-soft)]">{params.get("checkin")} → {params.get("checkout")} · {params.get("currency")||"INR"}</p></div>
    <div className="flex flex-wrap gap-2"><a href={data.primaryHref} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold">{data.exactCity?"View all stays":"Open worldwide booking search"} ↗</a>{trip&&<a href={trip} target="_blank" rel="noopener noreferrer sponsored" className={action}>Compare on Trip.com ↗</a>}</div>
   </div>
   <p className="text-xs text-[var(--text-soft)]">Property photos and details only. Confirm rates and availability on the booking site.</p>
   {data.stale&&<p className="text-xs text-[var(--text-soft)]">Showing cached property information. Confirm details on the booking site.</p>}
   {!data.items.length&&<div className="space-y-2 rounded-xl border border-[var(--border)] p-3"><p className="text-sm">{data.unavailable?"Hotel profiles are temporarily unavailable.":"No matching cached profiles were found for this destination."} This does not mean rooms are sold out.</p><button type="button" className={action} onClick={()=>setAttempt(n=>n+1)}>Retry hotel profiles</button></div>}
   {data.items.length>0&&<div className="grid min-w-0 gap-2 sm:grid-cols-3" aria-label="Filter loaded hotel profiles">
    <label className="text-xs font-semibold"><span className="block"> Hotel name or address</span><input type="search" className={field} value={name} maxLength={100} onChange={e=>{setName(e.target.value);setLimit(6);}}/></label>
    <label className="text-xs font-semibold">Star classification<select aria-label="Star classification" className={field} value={stars} onChange={e=>{setStars(e.target.value);setLimit(6);}}><option value="all">All classifications</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} stars</option>)}</select></label>
    <label className="text-xs font-semibold">Sort loaded profiles<select aria-label="Sort loaded profiles" className={field} value={sort} onChange={e=>{setSort(e.target.value);setLimit(6);}}><option value="recommended">Supplier order</option><option value="stars">Highest star classification</option><option value="name">Name A–Z</option></select></label>
   </div>}
   {data.items.length>0&&<p role="status" className="text-sm text-[var(--text-soft)]">Showing {Math.min(limit,filtered.length)} of {filtered.length} loaded profiles</p>}
   <div data-hotel-profile-grid="true" className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3">{filtered.slice(0,limit).map(item=><article key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
    <HotelPropertyImage src={item.image} name={item.name} className="aspect-[16/10] w-full object-cover" placeholderClassName="aspect-[16/10] flex items-center justify-center"/>
    <div className="flex flex-1 flex-col gap-2 p-3"><h4 className="text-sm font-semibold">{item.name}</h4><p className="text-xs text-[var(--text-soft)]">{item.address||item.city}</p>
    {item.stars&&<p className="text-xs text-[var(--text-soft)]">{item.stars}-star supplier classification</p>}
    <a href={item.href} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold mt-auto inline-flex min-h-11 items-center justify-center px-2 text-center text-xs font-semibold">Check rooms on booking site</a></div>
   </article>)}</div>
   {filtered.length>limit&&<button type="button" className={action+" w-full"} onClick={()=>setLimit(n=>n+6)}>Show more loaded hotels</button>}
   {!data.exactCity&&<p className="text-xs text-[var(--text-soft)]">Select {data.city} again on the booking site; your stay details are retained.</p>}
   <RelatedServices city={data.city} country={data.country} currency={params.get("currency")||"INR"}/>
  </>}
 </section>;
}
