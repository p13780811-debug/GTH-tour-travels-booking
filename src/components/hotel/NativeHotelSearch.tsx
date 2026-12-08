"use client";

import {useEffect,useId,useRef,useState} from "react";
import {loadNuiteeSdk,initializeNuiteeSdk} from "./nuitee-sdk";
import {mountNuiteePlacesTransport} from "./nuitee-places-transport";
import {hotelCurrency} from "@/lib/travel/hotel-currency";

/** Documented Nuitee SearchBar integration. The supplier owns autocomplete,
 * guest/date selection and the default White Label navigation. No custom search handler, sandbox or application-side destination lookup.
 * Only the exact public places XHR is routed through the same-origin gateway. */
export default function NativeHotelSearch({currency}:{currency:string}){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const root=useRef<HTMLDivElement>(null);
 const [attempt,setAttempt]=useState(0),[state,setState]=useState<"loading"|"ready"|"error">("loading");
 const displayCurrency=hotelCurrency(currency);
 const mountId="gth-native-hotel-search-"+id+"-"+attempt;
 useEffect(()=>{
  const element=root.current;if(!element)return;
  let active=true;
  const deepLinkParams=new URLSearchParams({language:"en",currency:displayCurrency}).toString();
  setState("loading");
  const restoreTransport=mountNuiteePlacesTransport();
  void loadNuiteeSdk("SearchBar",attempt>0).then(async sdk=>{
   if(!active||!element.isConnected)return;
   initializeNuiteeSdk(sdk);
   const color=getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
   await sdk.SearchBar.create({
    selector:"#"+mountId,deepLinkParams,
    ...(/^#[a-fA-F0-9]{6}$/.test(color)?{primaryColor:color}:{}),
    labelsOverride:{searchAction:"Find rooms",placePlaceholderText:"City, airport or landmark worldwide"}
   });
   if(active)setState("ready");
  }).catch(()=>{if(active)setState("error");});
  return ()=>{active=false;restoreTransport();element.replaceChildren();};
 },[mountId,displayCurrency,attempt]);
 return <>
  {state==="loading"&&<p role="status">Loading worldwide hotel search…</p>}
  <div key={mountId} ref={root} id={mountId} data-gth-native-hotel-search="true"
    className="min-w-0 w-full"
    aria-label="Worldwide hotel destination, dates and guests" />
  {state==="error"&&<div role="alert" className="gth-hotel-booking-error">
   <p>Hotel search could not load. Retry or use our secure booking site below.</p>
   <button type="button" className="gth-btn gth-hotel-booking-action" onClick={()=>setAttempt(n=>n+1)}>Retry hotel search</button>
  </div>}
 </>;
}
