"use client";
import {useCallback,useEffect,useId,useRef,useState,type ReactNode} from "react";
import {loadNuiteeSdk,initializeNuiteeSdk} from "./nuitee-sdk";
import styles from "./NuiteeHotelsListWidget.module.css";
import {HOTEL_CURRENCY_OPTIONS,hotelCurrency} from "@/lib/travel/hotel-currency";
import {hotelWhiteLabelSearchUrl} from "@/lib/travel/hotel-routing";

/** Use the official hosted SearchBar's default navigation: it owns the
 * exact selected worldwide Place ID, destination label, dates and guests.
 * Supplying onSearchClick disables that native handoff. Do not intercept it.
 * No custom Places proxy, credential or additional supplier endpoint. */
function SearchBar({currency,onFailure}:{currency:string;onFailure:()=>void}){
 const id="gth-stay-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const root=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  let live=true,started=false,failed=false,timer=0;
  const fail=()=>{if(live&&!failed){failed=true;window.clearTimeout(timer);onFailure();}};
  const hasControls=()=>Boolean(node.querySelector("input:not([type=hidden])")&&node.querySelector("button"));
  const markReady=()=>{if(live&&!failed&&hasControls()){setReady(true);window.clearTimeout(timer);}};
  const observe=new MutationObserver(markReady);
  observe.observe(node,{childList:true,subtree:true});
  const start=()=>{
   if(started||!live)return;started=true;
   timer=window.setTimeout(fail,25000);
   void loadNuiteeSdk("SearchBar").then(async sdk=>{
    if(!live||failed)return;
    initializeNuiteeSdk(sdk);
    const color=getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
    await sdk.SearchBar.create({selector:"#"+id,deepLinkParams:new URLSearchParams({language:"en",currency}).toString(),labelsOverride:{searchAction:"Search",placePlaceholderText:"City, airport or hotel destination"},...(/^#[0-9a-f]{6}$/i.test(color)?{primaryColor:color}:{})});
    if(!live||failed)return;
    markReady();
   }).catch(fail);
  };
  const visible=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){visible?.disconnect();start();}});
  if(visible)visible.observe(node);else start();
  return ()=>{live=false;visible?.disconnect();window.clearTimeout(timer);observe.disconnect();node.replaceChildren();};
 },[id,currency,onFailure]);
 return <div className="relative w-full min-w-0 max-w-full overflow-visible">
  {!ready&&<p role="status" className="text-sm text-[var(--text-soft)]">Loading worldwide hotel search…</p>}
  <div ref={root} id={id} data-gth-worldwide-stay-search="true" className={"min-h-16 min-w-0 w-full max-w-full "+styles.supplier+" "+styles.searchMount}/>
 </div>;
}
export default function WorldwideStayWidget({fallback,initialCurrency="INR",initialMode="worldwide",onCurrencyChange,onUnavailable}:{fallback:ReactNode;initialCurrency?:string;initialMode?:"saved"|"worldwide";onCurrencyChange?:(value:string)=>void;onUnavailable?:()=>void}){
 const [localCurrency,setLocalCurrency]=useState(hotelCurrency(initialCurrency));
 const currency=hotelCurrency(onCurrencyChange?initialCurrency:localCurrency);
 const [mode,setMode]=useState<"worldwide"|"saved">(initialMode);
 const [failed,setFailed]=useState(false);
 const handleFailure=useCallback(()=>{setFailed(true);setMode("saved");onUnavailable?.();},[onUnavailable]);
 return <div className="relative mt-4 w-full min-w-0 max-w-full space-y-3 overflow-visible">
  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
   {mode==="saved"&&<button type="button" className="gth-btn min-h-11 px-3 text-xs" onClick={()=>{setFailed(false);setMode("worldwide");}}>Retry worldwide search</button>}
   {mode==="worldwide"&&<label className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[var(--text)]">Currency<select aria-label="Hotel display currency" value={currency} onChange={e=>{const value=hotelCurrency(e.target.value);setLocalCurrency(value);onCurrencyChange?.(value);}} className="gth-input min-h-11 w-auto! max-w-32 shrink-0 px-3">{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>}
  </div>
  {mode==="worldwide"?<SearchBar key={currency} currency={currency} onFailure={handleFailure}/>:fallback}
  {failed&&mode==="saved"&&<p role="status" className="text-sm text-[var(--text-soft)]">Worldwide search did not load. Retry or open the secure booking site; the fallback is not a worldwide autocomplete.</p>}
  <div className="flex flex-wrap items-center gap-3 text-xs">
   <a href={hotelWhiteLabelSearchUrl(currency)} rel="noopener noreferrer sponsored" className="underline text-[var(--text)]">Open secure booking site</a>
  </div>
 </div>;
}
