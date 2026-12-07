"use client";

import {useEffect,useId,useRef,useState} from "react";
import {HOTEL_BOOKING_ORIGIN,HOTEL_WIDGET_SCRIPT} from "@/lib/travel/hotel-whitelabel";
import {hotelCurrency} from "@/lib/travel/hotel-currency";

type NativeSdk={
 init:(options:{domain:string;deepLinkParams:string})=>void;
 SearchBar:{create:(options:{
  selector:string;primaryColor?:string;deepLinkParams:string;
  labelsOverride:{searchAction:string;placePlaceholderText:string};
 })=>unknown};
};
type NativeWindow=Window&{LiteAPI?:NativeSdk};
// Same official CDN and script element as the existing supplier list widget.
const SCRIPT_ID="gth-nuitee-hotels-list-sdk";
let pending:Promise<NativeSdk>|null=null;
function loadNativeSdk(retry=false):Promise<NativeSdk>{
 const loaded=(window as NativeWindow).LiteAPI;
 if(loaded?.SearchBar?.create)return Promise.resolve(loaded);
 if(pending)return pending;
 const task=new Promise<NativeSdk>((resolve,reject)=>{
  let script=document.getElementById(SCRIPT_ID) as HTMLScriptElement|null;
  if(script&&script.src!==HOTEL_WIDGET_SCRIPT){reject(new Error("Unexpected supplier script"));return;}
  // A sibling supplier list may leave an already failed script in the DOM.
  // Its load/error events cannot fire again for listeners added on Retry.
  // Only replace our exact official script when the SDK is still unavailable
  // and there is no in-flight native loader (checked above).
  if(retry&&script){script.remove();script=null;}
  const created=!script;
  if(!script){script=document.createElement("script");script.id=SCRIPT_ID;script.src=HOTEL_WIDGET_SCRIPT;script.async=true;}
  const element=script;
  let timer=0;
  const cleanup=()=>{window.clearTimeout(timer);element.removeEventListener("load",finish);element.removeEventListener("error",fail);};
  const fail=()=>{cleanup();if(element.src===HOTEL_WIDGET_SCRIPT&&!(window as NativeWindow).LiteAPI?.SearchBar?.create)element.remove();reject(new Error("Hotel search unavailable"));};
  const finish=()=>{const sdk=(window as NativeWindow).LiteAPI;if(!sdk?.SearchBar?.create){fail();return;}cleanup();resolve(sdk);};
  element.addEventListener("load",finish,{once:true});element.addEventListener("error",fail,{once:true});
  timer=window.setTimeout(fail,20000);
  if(created)document.head.appendChild(element);
 });
 pending=task;
 void task.then(()=>{if(pending===task)pending=null;},()=>{if(pending===task)pending=null;});
 return task;
}

/** Documented Nuitee SearchBar integration. The supplier owns autocomplete,
 * guest/date selection and the default White Label navigation. No interception,
 * custom search handler, sandbox or application-side destination lookup. */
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
  void loadNativeSdk(attempt>0).then(async sdk=>{
   if(!active||!element.isConnected)return;
   sdk.init({domain:new URL(HOTEL_BOOKING_ORIGIN).hostname,deepLinkParams});
   const color=getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
   await sdk.SearchBar.create({
    selector:"#"+mountId,deepLinkParams,
    ...(/^#[a-fA-F0-9]{6}$/.test(color)?{primaryColor:color}:{}),
    labelsOverride:{searchAction:"Find rooms",placePlaceholderText:"City, airport or landmark worldwide"}
   });
   if(active)setState("ready");
  }).catch(()=>{if(active)setState("error");});
  return ()=>{active=false;element.replaceChildren();};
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
