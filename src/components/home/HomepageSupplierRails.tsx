"use client";
import {useEffect,useState,useRef} from "react";
import styles from "./FlagshipHome.module.css";
import {useTrip} from "./TripContext";
import {gateway,stayHref,tourHref} from "./trip";
import {findHotelDestination,resolveReviewedHotelRoute} from "@/lib/travel/hotel-reviewed-destinations";
import Link from "next/link";
import HotelPropertyImage from "@/components/hotel/HotelPropertyImage";
import {ArrowUpRight} from "lucide-react";
import HomepageRailArrows from "./HomepageRailArrows";
type Entry={id:string;name:string;city:string;image:string;href:string};
const cities=["Mumbai","Kolkata","Dubai","Tokyo","London"];
const activityCities=["Paris","London","Tokyo","Dubai","Mumbai","Kolkata"];
function safeImage(value:unknown):value is string{
 if(typeof value!=="string"||value.length>2048)return false;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.hostname.includes(".")&&!/(placeholder|no[-_]?image|default[-_]?hotel)/i.test(value);}catch{return false;}
}
function safeHref(value:unknown,kind:"hotel"|"activity"):value is string{
 if(typeof value!=="string")return false;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&(kind==="hotel"?u.hostname==="hotel.gthproglobal.com"&&/^\/hotels\/lp[0-9a-f]{5,32}$/.test(u.pathname):u.hostname==="wegotrip.com"&&/^\/[a-z0-9-]+-d[1-9][0-9]*\/[a-z0-9-]+-p[1-9][0-9]*\/$/.test(u.pathname));}catch{return false;}
}
export function HomepagePhotoRail({kind}:{kind:"hotel"|"activity"}){
 const {trip,save}=useTrip();
 const choices=kind==="hotel"?cities:activityCities;
 const anchor=useRef<HTMLElement>(null);
 const [selection,setCity]=useState("");
 const city=selection||(trip&&choices.includes(trip.city)?trip.city:choices[0]);
 useEffect(()=>{setCity("")},[trip]);
 const [requested,setRequested]=useState(false),[items,setItems]=useState<Entry[]>([]),[loading,setLoading]=useState(false),[failed,setFailed]=useState<string[]>([]),[unavailable,setUnavailable]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
  if(!anchor.current)return;
  if(!("IntersectionObserver" in window)){setRequested(true);return;}
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setRequested(true);observer.disconnect();}},{rootMargin:"120px"});
  observer.observe(anchor.current);return ()=>observer.disconnect();
 },[kind]);
 useEffect(()=>{
  if(!requested)return;
  const controller=new AbortController();setLoading(true);setItems([]);setFailed([]);setUnavailable(false);
  const path=kind==="hotel"?"/api/homepage-stays":"/api/travel/experiences";
  void fetch(path+"?"+new URLSearchParams({city}),{signal:controller.signal}).then(async res=>{
   if(!res.ok)throw Error();const data=await res.json();if(!Array.isArray(data.items)||data.available===false||data.unavailable===true)throw Error();
   const photos=new Set<string>(),ids=new Set<string>();
   const result:Entry[]=[];
   for(const row of data.items.slice(0,12)){
    const name=kind==="hotel"?row.name:row.title,location=kind==="hotel"?row.city:row.city?.name;
    if(typeof name!=="string"||typeof location!=="string"||!safeImage(row.image)||!safeHref(row.href,kind))continue;
    const imageKey=new URL(row.image).origin+new URL(row.image).pathname,id=String(row.id);
    if(photos.has(imageKey)||ids.has(id))continue;
    photos.add(imageKey);ids.add(id);result.push({id,name,city:location,image:row.image,href:row.href});
   }
   if(!controller.signal.aborted)setItems(result);
  }).catch(()=>{if(!controller.signal.aborted)setUnavailable(true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return ()=>controller.abort();
 },[city,kind,requested,retry]);
 const visible=items.filter(i=>i.city.toLowerCase()===city.toLowerCase()&&!failed.includes(i.id));
 const country=findHotelDestination(city)?.[1];
 const booking=trip&&country?stayHref({...trip,city,country,airport:""}):null;
 function choose(name:string){
   setCity(name);setRequested(true);
   const place=findHotelDestination(name);
   if(trip&&place)save(new URLSearchParams({...trip,city:name,country:place[1],airport:gateway(name,place[1])?.code||""}));
 }
 function itemHref(item:Entry){
   if(kind!=="hotel"||!trip)return item.href;
   const url=new URL(item.href);
   const result=resolveReviewedHotelRoute({hotelId:url.pathname.split("/").pop(),checkIn:trip.checkin,
     checkOut:trip.checkout,adults:trip.adults,rooms:trip.rooms,currency:trip.currency});
   if(result.status!=="ready")return item.href;
   new URL(result.url).searchParams.forEach((value,key)=>url.searchParams.set(key,value));
   return url.href;
 }
 return <section ref={anchor} className="min-w-0" aria-label={kind==="hotel"?"Individual hotel discovery":"Tours and activities"}>
  <h2 className="text-xl font-bold text-[var(--text)] sm:text-2xl">{kind==="hotel"?"Featured stays":"Curated experiences · Things to do"}</h2>
  <p className="mt-1 text-sm text-[var(--text-soft)]">{kind==="hotel"?"Property photos and exact booking pages. Check dates and guests when booking.":"Explore real experience listings and choose your visit date."}</p>
  <div className="my-3 flex flex-wrap items-center gap-2">{choices.map(name=><button type="button" key={name} aria-pressed={city===name} onClick={()=>choose(name)} className={(city===name?"border-[var(--gold)] text-[var(--gold)]":"border-[var(--border)] text-[var(--text)]")+" border bg-[var(--card)] min-h-11 rounded-full px-3 text-sm"}>{name}</button>)}<button type="button" onClick={()=>{setRequested(true);setRetry(v=>v+1);}} className="gth-btn min-h-11 rounded-xl px-3 text-sm">Explore {city}</button></div>
  {loading&&<p role="status" className="text-sm text-[var(--text-soft)]">Checking catalogue…</p>}
  {!loading&&requested&&unavailable&&<p role="status" className="text-sm text-[var(--text-soft)]">The catalogue could not be loaded. Use Explore to retry or browse the destination.</p>}
  {!loading&&requested&&!unavailable&&!visible.length&&<p className="text-sm text-[var(--text-soft)]">{kind==="hotel"?"No cached hotel profiles are available for this city.":"No experience photos are available for this city."}</p>}
  <HomepageRailArrows railId={"home-supplier-"+kind} label={kind==="hotel"?"featured stays":"curated experiences"}/>
  <ul id={"home-supplier-"+kind} className="flex min-w-0 snap-x gap-3 overflow-x-auto scrollbar-hide overflow-y-hidden overscroll-x-contain pb-2">{visible.map(item=><li key={item.id} className="w-[68%] shrink-0 snap-start sm:w-[calc(50%_-_0.375rem)] lg:w-[calc(25%_-_0.5625rem)]"><a href={itemHref(item)} target="_blank" rel="noopener noreferrer sponsored" className={"block h-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] "+styles.glassCard}>{kind==="hotel"?<HotelPropertyImage src={item.image} name={item.name} className="aspect-[16/10] w-full object-cover" placeholderClassName="aspect-[16/10] flex items-center justify-center"/>:<img src={item.image} alt={item.name} width={640} height={400} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(old=>[...old,item.id])} className="aspect-[16/10] w-full object-cover"/>}<div className="p-3"><h3 className="font-semibold text-[var(--text)]">{item.name}</h3><p className="text-sm text-[var(--text-soft)]">{item.city}</p><span className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[var(--gold)]">{kind==="hotel"?"Check rooms":"View experience"}<ArrowUpRight size={15}/></span></div></a></li>)}</ul>
  <Link prefetch={false} href={kind==="hotel"?booking||"/hotels?"+new URLSearchParams({city,country:country||"",view:"booking"}):tourHref(city,trip?.currency)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">Browse all in {city}<ArrowUpRight size={15}/></Link>
 </section>;
}
export default function HomepageSupplierRails(){return <div className="space-y-10"><HomepagePhotoRail kind="hotel"/><HomepagePhotoRail kind="activity"/></div>;}
