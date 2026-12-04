"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {ArrowUpRight,Plane,Hotel,Ticket,BriefcaseBusiness,Route} from "lucide-react";
import {buildMission,missionHotels,missionHotelHref,type MissionContext,type MissionDates,type MissionHotel} from "@/lib/mobile/mission-planning";
import type {PackagePlan} from "@/lib/travel/package-planner";
import type {AppArea} from "@/lib/mobile/app-area";
import {areaAirport} from "@/lib/mobile/mission-planning";
import {airportIndex} from "@/lib/travel/nuiteeAirportIndex";
import {findStadium} from "@/lib/travel/stadiums";
import {mobileAppHref} from "@/lib/mobile/routes";
import useAppDisplay from "./useAppDisplay";
import {MISSION_DRAFT_KEY,parseMissionDraft,saveMissionDraft} from "@/lib/mobile/mission-draft";
import HotelPropertyImage from "@/components/hotel/HotelPropertyImage";
import AppTrustLine from "./AppTrustLine";

type Snapshot={items:MissionHotel[];stale:boolean};
// A bounded 24-hour in-session snapshot reuses the existing server cache and
// global read budget. Different mission types reuse the same city response.
const previews=new Map<string,{at:number;pending:Promise<unknown>}>();
function profiles(goal:MissionContext){
 const key=goal.country+":"+goal.city.toLocaleLowerCase("en"),existing=previews.get(key);
 if(existing&&Date.now()-existing.at<86400000)return existing.pending.then(raw=>missionHotels(raw,goal));
 const pending=fetch("/api/hotels/discovery?"+new URLSearchParams({country:goal.country,city:goal.city}),{signal:AbortSignal.timeout(10000)})
  .then(async response=>response.ok?await response.json():null).catch(()=>null);
 if(previews.size>=12)previews.delete(previews.keys().next().value!);
 previews.set(key,{at:Date.now(),pending});return pending.then(raw=>missionHotels(raw,goal));
}
const field="mt-1 block min-h-11 min-w-0 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-sm text-[var(--text)] scheme-light dark:scheme-dark";
export default function AppMissionContent({goal,originArea}:{goal:MissionContext;originArea:AppArea}){
 const {currency}=useAppDisplay();
 const arrivalAirport=areaAirport({country:goal.country,city:goal.city,source:"selected"}),detectedOrigin=areaAirport(originArea),venue=findStadium(goal.venue);
 const [restored]=useState(()=>{try{return parseMissionDraft(localStorage.getItem(MISSION_DRAFT_KEY),goal);}catch{return null;}});
 const [destination,setDestination]=useState(restored?.destination||arrivalAirport);
 const [dates,setDates]=useState<MissionDates>(restored?.dates||{origin:detectedOrigin!==arrivalAirport?detectedOrigin:"",start:"",end:"",adults:"2",rooms:"1"});
 const datePanel=useRef<HTMLDetailsElement>(null);
 const [plan,setPlan]=useState<PackagePlan|null>(null),[error,setError]=useState("");
 const [hotels,setHotels]=useState<Snapshot|null>(null),[loading,setLoading]=useState(true);
 useEffect(()=>{let current=true;setLoading(true);setHotels(null);void profiles(goal).then(value=>{if(current){setHotels(value);setLoading(false);}});return ()=>{current=false;};},[goal]);
 // A changed display currency invalidates the prior handoff; never perform FX.
 const currentPlan=plan?.trip.currency===currency?plan:null;
 const edit=(change:Partial<MissionDates>)=>{const next={...dates,...change};setDates(next);saveMissionDraft(goal,next,destination);setPlan(null);setError("");};
 const closest=hotels?.items[0];
 const flight=currentPlan?.legs.find(leg=>leg.id==="flight"),stay=currentPlan?.legs.find(leg=>leg.id==="hotel"),transfer=currentPlan?.legs.find(leg=>leg.id==="transfer");
 const stayHref=currentPlan&&closest?missionHotelHref(closest.profile,currentPlan):stay?.href||"/app/hotels?"+new URLSearchParams({city:goal.city,country:goal.country});
 const third=goal.purpose==="business"?{href:"/app/tenders?"+new URLSearchParams({country:goal.country}),title:"Explore country opportunities",detail:"Published notices, then official documents",Icon:BriefcaseBusiness}:goal.purpose==="matchday"?{href:"/app/services/stadiums?"+new URLSearchParams(venue?{venue:venue.slug}:{q:goal.city}),title:venue?"Check "+venue.name+" sources":"Find event sources in "+goal.city,detail:"Match admission and venue tours are separate",Icon:Ticket}:{href:"/app/services/tours?"+new URLSearchParams({q:goal.city}),title:"Explore "+goal.city+" experiences",detail:"Choose the exact product, date and participants",Icon:Ticket};
 return <div data-app-mission={goal.purpose}>
  <p className="text-xs leading-5 text-[var(--text-soft)]">One plan for {goal.city}: flights, stays and {goal.purpose==="business"?"business research":"experiences"}. Booking totals are confirmed separately by each provider.</p>
  <details ref={datePanel} className="mt-3 rounded-xl border border-[var(--border)] p-3"><summary className="min-h-11 cursor-pointer text-xs font-semibold">{currentPlan?"Edit dates & travellers":"Add dates & travellers"} · {currency}</summary>
  <form onSubmit={event=>{event.preventDefault();const result=buildMission(goal,dates,currency,destination);if(result.ok){setPlan(result.plan);setError("");if(datePanel.current)datePanel.current.open=false;}else{setPlan(null);setError(result.error);}}} className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
   <h3 className="text-sm font-semibold">Add dates for booking links</h3>
   <div className="mt-2 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
    <label className="text-xs">Departure (optional)<select aria-label="Departure (optional)" value={dates.origin} onChange={event=>edit({origin:event.target.value})} className={field}><option value="">Already nearby / add later</option>{airportIndex.map(airport=><option key={airport.code} value={airport.code}>{airport.city} ({airport.code})</option>)}</select></label>
    <label className="text-xs">Arrival airport<select aria-label="Arrival airport" value={destination} onChange={event=>{setDestination(event.target.value);saveMissionDraft(goal,dates,event.target.value);setPlan(null);}} className={field}><option value="">Choose in flight search</option>{airportIndex.filter(airport=>airport.countryCode===goal.country&&airport.city.toLocaleLowerCase("en")===goal.city.toLocaleLowerCase("en")).map(airport=><option key={airport.code} value={airport.code}>{airport.city} ({airport.code})</option>)}</select></label>
    <label className="text-xs">Departure / check-in<input type="date" required value={dates.start} onChange={event=>edit({start:event.target.value})} className={field}/></label>
    <label className="text-xs">Return / check-out<input type="date" required value={dates.end} min={dates.start||undefined} onChange={event=>edit({end:event.target.value})} className={field}/></label>
    <label className="text-xs">Adults per room<select aria-label="Adults per room" value={dates.adults} onChange={event=>edit({adults:event.target.value})} className={field}>{[1,2,3,4].map(value=><option key={value}>{value}</option>)}</select></label>
    <label className="text-xs">Rooms<select aria-label="Rooms" value={dates.rooms} onChange={event=>edit({rooms:event.target.value})} className={field}>{[1,2,3,4].map(value=><option key={value}>{value}</option>)}</select></label>
   </div>
   <button type="submit" className="gth-btn-gold mt-3 inline-flex min-h-11 w-full items-center justify-center px-3 text-sm font-semibold">Build my plan</button>
   {error&&<p role="alert" className="mt-2 text-xs leading-5">{error}</p>}
   <button type="button" className="mt-2 inline-flex min-h-11 items-center text-xs underline" onClick={()=>{try{localStorage.removeItem(MISSION_DRAFT_KEY);}catch{}setDates({origin:"",start:"",end:"",adults:"2",rooms:"1"});setDestination(arrivalAirport);setPlan(null);}}>Clear saved trip details</button>
   <p className="mt-2 text-xs text-[var(--text-soft)]">Trip fields stay on this device. Source prices and payment details are never saved.</p>
  </form></details>
   {currentPlan&&<p role="status" className="mt-2 text-xs">{currentPlan.nights} nights · {currentPlan.trip.adults*currentPlan.trip.rooms} hotel guests · {currency}. Reconfirm flight passengers with the provider.</p>}
  <div aria-label="Your connected mission" className="mt-4 grid gap-3">
   <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><h3 className="inline-flex items-center gap-2 text-sm font-semibold"><Plane size={17} aria-hidden="true"/>{dates.origin?airportIndex.find(airport=>airport.code===dates.origin)?.city+" → ":"Travel to "}{goal.city}</h3><p className="mt-2 text-xs text-[var(--text-soft)]">{dates.origin?`Planning route · ${dates.origin} → ${destination||"select arrival airport"}. `:"Flights are optional when you are already nearby. "}Confirm route, travel dates and fare in flight search.</p><MissionAction href={flight?.href||"/app/flights"}>{flight?"Compare flights":"Open flight search"}</MissionAction><AppTrustLine/></section>
   <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">{closest?.profile.image&&<div className="mb-3 h-24 overflow-hidden rounded-xl"><HotelPropertyImage src={closest.profile.image} name={closest.profile.name} className="h-full w-full object-cover" placeholderClassName="flex h-full items-center justify-center text-xs text-[var(--text-soft)]"/></div>}<h3 className="inline-flex items-center gap-2 text-sm font-semibold"><Hotel size={17} aria-hidden="true"/>{closest?.profile.name||"Stays in "+goal.city}</h3>
    {loading?<p role="status" className="mt-2 text-xs text-[var(--text-soft)]">Checking cached hotel profiles…</p>:<p data-mission-hotel-fact className="mt-2 text-xs leading-5 text-[var(--text-soft)]">{closest?`${hotels!.items.length} returned hotel ${hotels!.items.length===1?"preview":"previews"}${closest.profile.stars?` · ${closest.profile.stars}-star supplier classification`:""}${hotels!.stale?" · Cached content may be older":""}`:"Hotel profiles are unavailable for this city. The booking search remains available."}</p>}
    {closest?.distanceKm!==null&&closest?.distanceKm!==undefined&&<p className="mt-2 text-xs leading-5 text-[var(--text-soft)]">Closest in this returned preview · approximately {closest.distanceKm<1?`${Math.round(closest.distanceKm*1000/50)*50} m`:`${closest.distanceKm.toFixed(1)} km`} straight-line to {venue?.name||"the venue"}. Walking routes may differ.</p>}
    <MissionAction href={stayHref}>{currentPlan?"See rooms & availability":"Choose stay dates"}</MissionAction><AppTrustLine/>
   </section>
   <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><h3 className="inline-flex items-center gap-2 text-sm font-semibold"><third.Icon size={17} aria-hidden="true"/>{goal.purpose==="business"?"Bids & arrival":goal.purpose==="matchday"?"Match & arrival":"Explore & arrive"}</h3><p className="mt-2 text-xs text-[var(--text-soft)]">{third.detail}</p><MissionAction href={third.href}>{third.title}</MissionAction><MissionAction href={transfer?.href||"/app/services/transfers"} secondary><Route size={14} aria-hidden="true"/>Plan airport transfer</MissionAction><AppTrustLine source={goal.purpose==="business"}/></section>
  </div>
  <Link href={"/app/packages?"+new URLSearchParams({city:goal.city,country:goal.country})+"#package-builder"} prefetch={false} className="mt-4 inline-flex min-h-11 items-center text-xs underline">Open the full trip budget planner</Link>
 </div>;
}
function MissionAction({href,children,secondary=false}:{href:string;children:React.ReactNode;secondary?:boolean}){
 const target=href.startsWith("/")?mobileAppHref(href):href;
 const internal=target.startsWith("/app/");
 const classes=(secondary?"gth-btn":"gth-btn-gold")+" mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 px-3 text-xs font-semibold";
 return internal?<Link href={target} prefetch={false} className={classes}>{children}<ArrowUpRight size={14} aria-hidden="true"/></Link>:<a href={target} target="_blank" rel={target.startsWith("/")?"noopener noreferrer":"noopener noreferrer sponsored"} className={classes}>{children}<ArrowUpRight size={14} aria-hidden="true"/></a>;
}
