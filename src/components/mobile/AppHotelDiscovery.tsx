"use client";

import useAppDisplay from "./useAppDisplay";
import dynamic from "next/dynamic";
import {useEffect,useRef,useState} from "react";
import {useAppExperience} from "./AppExperienceProvider";
import {nearbyTravelCity} from "@/lib/mobile/nearby-travel-area";

const NearbyHotelDiscovery=dynamic(()=>import("@/components/hotel/NearbyHotelDiscovery"),{ssr:false});
const keepExistingCountryScope=()=>{};

/** Reuse the existing cached, free hotel-content route and trusted ingress geo.
 * Mount only near the viewport; never add a rates, Places or Price Index call.
 */
export default function AppHotelDiscovery(){
 const {currency}=useAppDisplay();
 const area=useAppExperience()?.area;
 const anchor=useRef<HTMLElement>(null);
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  if(!anchor.current)return;
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}
  },{rootMargin:"160px"});
  observer.observe(anchor.current);
  return ()=>observer.disconnect();
 },[]);
 return <section ref={anchor} aria-label="Hotels around your area" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3">
  <p className="mb-1 text-sm leading-5 text-[var(--text-soft)]">{area?.source==="ingress"&&area.city?`Approximate location from your connection: ${area.city} (${area.country}). This is not your device’s GPS location.`:area?.source==="selected"&&area.city?`Selected location: ${area.city} (${area.country}).`:area?.source==="selected"&&area.country?"Country selected. Choose a city to see local stays.":"No city detected. Choose a city to see local stays."}</p>
  {visible?<NearbyHotelDiscovery key={area?.country+":"+area?.city+":"+area?.source} initialArea={area?.country?{country:area.country,city:area.city}:undefined} cityOnly={Boolean(area?.country&&area.city)} nearbyCity={area?nearbyTravelCity(area)??undefined:undefined} currency={currency} onCountry={keepExistingCountryScope}/>:<div><h2>Discover stays near you</h2><p className="text-sm text-[var(--text-soft)]">Explore your area or choose somewhere new.</p><button type="button" className="gth-btn min-h-11 px-4" onClick={()=>setVisible(true)}>Explore hotels</button></div>}
 </section>;
}
