"use client";
import {useCallback,useEffect,useId,useRef,useState,type ReactNode} from "react";
import {loadNuiteeSdk,initializeNuiteeSdk} from "./nuitee-sdk";
import {connectNuiteeWidgetTheme} from "./nuitee-widget-theme";
import styles from "./NuiteeHotelsListWidget.module.css";
import {HOTEL_CURRENCY_OPTIONS,hotelCurrency} from "@/lib/travel/hotel-currency";
import {hotelWhiteLabelSearchUrl} from "@/lib/travel/hotel-routing";
import {hotelWidgetSearchParams} from "@/lib/travel/hotel-whitelabel";

/** The official hosted SearchBar owns destination selection, dates, occupancies
 * and dates/guests. The documented click callback uses the existing validated
 * booking redirect. No REST proxy, credential or custom autocomplete is used.
 * Mount only when visible; keep the existing known-destination search as a
 * separate recovery path rather than asking for the same details twice. */
function SearchBar({currency,onFailure}:{currency:string;onFailure:()=>void}){
 const id="gth-stay-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const root=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 const [searchError,setSearchError]=useState(false);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  let live=true,started=false,timer=0;
  const fail=()=>{if(live)onFailure();};
  const observe=new MutationObserver(()=>{if(live&&node.querySelector("input,button")){setReady(true);window.clearTimeout(timer);}});
  const disconnectTheme=connectNuiteeWidgetTheme(node);
  observe.observe(node,{childList:true,subtree:true});
  const start=()=>{
   if(started||!live)return;started=true;
   void loadNuiteeSdk("SearchBar").then(async sdk=>{
    if(!live)return;
    initializeNuiteeSdk(sdk);
    const color=getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
    await sdk.SearchBar.create({selector:"#"+id,onSearchClick:(searchData:unknown)=>{
     if(!live)return;
     const params=hotelWidgetSearchParams(searchData,currency);
     if(!params){setSearchError(true);return;}
     setSearchError(false);
     window.location.assign("/api/hotels/booking?"+params.toString());
    },deepLinkParams:new URLSearchParams({language:"en",currency}).toString(),labelsOverride:{searchAction:"Find rooms",placePlaceholderText:"City, airport or hotel destination"},...(/^#[0-9a-f]{6}$/i.test(color)?{primaryColor:color}:{})});
    if(!live)return;
    if(node.querySelector("input,button"))setReady(true);
    else timer=window.setTimeout(fail,12000);
   }).catch(fail);
  };
  const visible=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){visible?.disconnect();start();}});
  if(visible)visible.observe(node);else start();
  return ()=>{live=false;visible?.disconnect();window.clearTimeout(timer);observe.disconnect();disconnectTheme();node.replaceChildren();};
 },[id,currency,onFailure]);
 return <div className="min-w-0">
  {!ready&&<p role="status" className="text-sm text-[var(--text-soft)]">Loading worldwide hotel search…</p>}
  <div ref={root} id={id} data-gth-worldwide-stay-search="true" className={"min-h-16 min-w-0 w-full "+styles.supplier}/>
  {searchError&&<p role="alert" className="text-sm text-[var(--text)]">Choose a destination from the suggestions and confirm valid dates and guests. If suggestions are unavailable, use saved destinations or open the booking site.</p>}
 </div>;
}
export default function WorldwideStayWidget({fallback,initialCurrency="INR"}:{fallback:ReactNode;initialCurrency?:string}){
 const [currency,setCurrency]=useState(hotelCurrency(initialCurrency));
 const [mode,setMode]=useState<"worldwide"|"saved">("worldwide");
 const [failed,setFailed]=useState(false);
 const handleFailure=useCallback(()=>{setFailed(true);setMode("saved");},[]);
 return <div className="mt-4 min-w-0 space-y-3">
  {mode==="worldwide"?<>
   <label className="flex items-center justify-end gap-2 text-xs font-semibold text-[var(--text)]">Currency<select value={currency} onChange={e=>setCurrency(hotelCurrency(e.target.value))} className="min-h-10 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3">{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>
   <SearchBar key={currency} currency={currency} onFailure={handleFailure}/>
  </>:fallback}
  {failed&&mode==="saved"&&<p role="status" className="text-sm text-[var(--text-soft)]">Worldwide search did not load. Search a saved destination or use the secure booking site.</p>}
  <div className="flex flex-wrap items-center gap-3 text-xs">
   <button type="button" className="underline text-[var(--text)]" onClick={()=>{setFailed(false);setMode(value=>value==="worldwide"?"saved":"worldwide");}}>{mode==="worldwide"?"Use saved destinations":"Search worldwide destinations"}</button>
   <a href={hotelWhiteLabelSearchUrl(currency)} rel="noopener noreferrer sponsored" className="underline text-[var(--text)]">Open secure booking site</a>
  </div>
 </div>;
}
