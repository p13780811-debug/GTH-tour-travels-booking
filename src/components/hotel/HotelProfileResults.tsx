"use client";
import {useEffect,useState} from "react";
import HotelPropertyImage from "./HotelPropertyImage";
import {HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";
import type {HotelProfileCard} from "@/lib/travel/hotel-profile-cards";
type Result={city:string;country:string;items:HotelProfileCard[];stale:boolean;primaryHref:string;exactCity:boolean;unavailable?:boolean};
function safeTarget(value:string,id?:string){
 try{const u=new URL(value);return u.origin===HOTEL_BOOKING_ORIGIN&&!u.username&&!u.password&&!u.hash&&(id? /^lp[0-9a-f]{5,32}$/.test(id)&&u.pathname==="/hotels/"+id:u.pathname==="/"||u.pathname==="/hotels");}catch{return false;}
}
export default function HotelProfileResults({query}:{query:string}){
 const [data,setData]=useState<Result|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true);
 useEffect(()=>{
  const controller=new AbortController();const timer=window.setTimeout(()=>controller.abort(),7000);let active=true;
  void fetch("/api/hotels/profiles",{method:"POST",body:query,headers:{"Content-Type":"application/x-www-form-urlencoded"},cache:"no-store",signal:controller.signal})
   .then(async response=>{if(!response.ok)throw Error();const result=await response.json() as Result;if(!Array.isArray(result.items)||!safeTarget(result.primaryHref))throw Error();if(active)setData(result);})
   .catch(()=>{if(active)setError(true);}).finally(()=>{window.clearTimeout(timer);if(active)setLoading(false);});
  return()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[query]);
 return <section aria-label="Destination hotel profiles" className="mt-5 min-w-0 space-y-3">
  {loading&&<p role="status" className="text-sm">Loading destination property profiles…</p>}
  {error&&<p role="alert" className="text-sm">Hotel profiles could not be checked. Use the existing booking options or try again.</p>}
  {data&&<>
   <h3 className="text-lg font-semibold">Hotel profiles in {data.city}, {data.country}</h3>
   <p className="text-xs text-[var(--text-soft)]">Property information only. Availability, room rates and payment are handled on the secure booking site.</p>
   {data.stale&&<p className="text-xs text-[var(--text-soft)]">Showing recently cached property information.</p>}
   {!data.items.length&&<p className="text-sm">{data.unavailable?"Hotel profiles are temporarily unavailable.":"No matching cached profiles were found for this destination."} This does not mean rooms are sold out.</p>}
   <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">{data.items.filter(item=>safeTarget(item.href,item.id)).map(item=><article key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
    <HotelPropertyImage src={item.image} name={item.name} className="aspect-[16/10] w-full object-cover" placeholderClassName="aspect-[16/10] flex items-center justify-center"/>
    <div className="flex flex-1 flex-col gap-2 p-3"><h4 className="text-sm font-semibold">{item.name}</h4><p className="text-xs text-[var(--text-soft)]">{item.address||item.city}</p>
    {item.stars&&<p className="text-xs text-[var(--text-soft)]">{item.stars}-star supplier classification</p>}
    <a href={item.href} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold mt-auto inline-flex min-h-11 items-center justify-center px-2 text-center text-xs font-semibold">Check rooms on booking site</a></div>
   </article>)}</div>
   {!data.exactCity&&<p className="text-xs text-[var(--text-soft)]">For the worldwide picker, select {data.city} again on the booking site. Your selected stay details are retained.</p>}
   <a href={data.primaryHref} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn inline-flex min-h-11 items-center px-3 text-sm font-semibold">{data.exactCity?"View destination booking results":"Open worldwide booking search"}</a>
   <nav aria-label="Related destination services" className="flex flex-wrap gap-2"><a className="gth-btn px-3 py-2 text-xs" href={"/tours?"+new URLSearchParams({city:data.city,country:data.country})}>Tours &amp; activities</a><a className="gth-btn px-3 py-2 text-xs" href={"/transport?"+new URLSearchParams({to:data.city+", "+data.country})}>Transport options</a></nav>
  </>}
 </section>;
}
