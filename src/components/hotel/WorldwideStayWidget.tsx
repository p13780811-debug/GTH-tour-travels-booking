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
  let live=true,failed=false,timer=0;
  const fail=()=>{if(live&&!failed){failed=true;window.clearTimeout(timer);onFailure();}};
  const hasControls=()=>Boolean(node.querySelector("input:not([type=hidden])")&&node.querySelector("button"));
  const markReady=()=>{if(live&&!failed&&hasControls()){setReady(true);window.clearTimeout(timer);}};
  const observe=new MutationObserver(markReady);
  observe.observe(node,{childList:true,subtree:true});
  // Mounting already requires an explicit click. Do not wait for scrolling
  // before starting the SDK or the fallback timeout.
  timer=window.setTimeout(fail,25000);
  void loadNuiteeSdk("SearchBar").then(async sdk=>{
   if(!live||failed)return;
   initializeNuiteeSdk(sdk);
   const color=getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
   await sdk.SearchBar.create({selector:"#"+id,deepLinkParams:new URLSearchParams({language:"en",currency}).toString(),labelsOverride:{searchAction:"Search",placePlaceholderText:"City, airport or hotel destination"},...(/^#[0-9a-f]{6}$/i.test(color)?{primaryColor:color}:{})});
   if(!live||failed)return;
   markReady();
  }).catch(fail);
  return ()=>{live=false;window.clearTimeout(timer);observe.disconnect();node.replaceChildren();};
 },[id,currency,onFailure]);
 return <div className="relative w-full min-w-0 max-w-full overflow-visible">
  {!ready&&<p role="status" className="text-sm text-[var(--text-soft)]">Loading worldwide hotel search…</p>}
  <div ref={root} id={id} data-gth-worldwide-stay-search="true" className={"min-h-16 min-w-0 w-full max-w-full "+styles.supplier+" "+styles.searchMount}/>
 </div>;
}
/** Native White Label navigation remains available even if its cross-origin
 * autocomplete is blocked. Do not guess a Place ID or proxy a paid endpoint. */
export function WorldwideBookingLink({currency,primary=false,onPanelChange,alternative}:{alternative?:ReactNode;currency:string;primary?:boolean;onPanelChange?:(open:boolean)=>void}){
 const panel=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState(false);
 const href=hotelWhiteLabelSearchUrl(currency);
 return <>
  <button type="button" aria-haspopup="dialog" className="gth-btn-gold min-h-12 w-full px-4 text-base font-semibold sm:flex-1"
   onClick={()=>{if(!panel.current?.showModal){window.location.href=href;return;}panel.current.showModal();setOpen(true);onPanelChange?.(true);}}>Search stays worldwide</button>
  {alternative ?? <a href={href} data-gth-worldwide-booking-link="true" rel="noopener noreferrer sponsored" className={(primary?"gth-btn-gold":"gth-btn")+" inline-flex min-h-11 w-full items-center justify-center px-4 text-sm font-semibold sm:w-auto"}>Open worldwide booking site</a>}
  <dialog ref={panel} aria-label="GTH PRO hotel search" onClose={()=>{setOpen(false);onPanelChange?.(false);}}
   className="m-auto h-dvh max-h-dvh w-full max-w-full overflow-hidden border border-[var(--border)] bg-[var(--bg)] p-0 text-[var(--text)] open:flex open:flex-col sm:h-[92dvh] sm:max-w-6xl sm:rounded-2xl">
   <div className="gth-glass flex shrink-0 items-center justify-between gap-2 px-3 py-2">
    <strong className="text-sm">GTH PRO · Stays</strong>
    <a href={open?href:undefined} rel="noopener noreferrer sponsored" className="text-xs underline">Open full page</a>
    <button type="button" className="gth-btn min-h-11 px-3" onClick={()=>panel.current?.close()}>Close</button>
   </div>
   {open&&<iframe src={href} title="GTH PRO worldwide stays" sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-top-navigation-by-user-activation" referrerPolicy="strict-origin" className="min-h-0 w-full flex-1 border-0"/>}
  </dialog>
 </>;
}
export default function WorldwideStayWidget({fallback,fallbackKind="saved",initialCurrency="INR",initialMode="worldwide",onCurrencyChange,onUnavailable,comparison}:{comparison?:true|(()=>void)|{href:string;city:string};fallback:ReactNode;fallbackKind?:"saved"|"hosted";initialCurrency?:string;initialMode?:"saved"|"worldwide";onCurrencyChange?:(value:string)=>void;onUnavailable?:()=>void}){
 const [localCurrency,setLocalCurrency]=useState(hotelCurrency(initialCurrency));
 const currency=hotelCurrency(onCurrencyChange?initialCurrency:localCurrency);
 const [inline,setInline]=useState(false);
 const [hydrated,setHydrated]=useState(false);
 // The static app shell can paint before React has attached click handlers.
 useEffect(()=>setHydrated(true),[]);
 const [mode,setMode]=useState<"worldwide"|"saved">(initialMode);
 const [failed,setFailed]=useState(false);
 // A slow SDK failure must not close an active hosted search.
 const panelActive=useRef(false);
 const failurePending=useRef(false);
 const handleFailure=useCallback(()=>{
  if(panelActive.current){failurePending.current=true;return;}
  setFailed(true);setMode("saved");onUnavailable?.();
 },[onUnavailable]);
 function panelChanged(open:boolean){
  panelActive.current=open;
  if(!open&&failurePending.current){failurePending.current=false;handleFailure();}
 }
 return <div className="relative mt-4 w-full min-w-0 max-w-full space-y-3 overflow-visible">
  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
   {mode==="saved"&&<button type="button" className="gth-btn min-h-11 px-3 text-xs" onClick={()=>{setInline(false);setFailed(false);setMode("worldwide");}}>Return to worldwide search</button>}
   {mode==="worldwide"&&<label className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[var(--text)]">Currency<select aria-label="Hotel display currency" value={currency} onChange={e=>{const value=hotelCurrency(e.target.value);setLocalCurrency(value);onCurrencyChange?.(value);}} className="gth-input min-h-11 w-auto! max-w-32 shrink-0 px-3">{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>}
  </div>
  {(mode==="worldwide"||fallbackKind==="saved")&&<div className="gth-glass flex min-w-0 flex-wrap items-center gap-3 rounded-2xl p-3"><span className="w-full text-sm font-semibold">City, airport, neighbourhood or hotel</span><WorldwideBookingLink currency={currency} primary={mode==="saved"} onPanelChange={panelChanged}
    alternative={comparison&&!inline&&!failed ? mode==="saved" ? false :
     typeof comparison==="object" ? <a className="gth-btn inline-flex min-h-12 w-full items-center justify-center px-4 text-sm font-semibold sm:w-auto" href={comparison.href} rel="sponsored noopener noreferrer">Compare {comparison.city} on Trip.com</a> :
     <button type="button" className="gth-btn min-h-12 w-full px-4 text-sm font-semibold sm:w-auto" onClick={comparison===true?()=>setMode("saved"):comparison}>Compare on Trip.com</button>
     : undefined}/></div>}
  {mode==="worldwide"&&<div className="flex flex-wrap items-center gap-3 text-sm">
   {comparison!==true&&fallbackKind==="saved"&&fallback&&<button type="button" className="gth-btn min-h-11 px-3" onClick={()=>setMode("saved")}>Search saved destinations</button>}
   <button type="button" aria-expanded={inline} disabled={!hydrated} className="min-h-11 underline underline-offset-4 disabled:opacity-60" onClick={()=>setInline(value=>!value)}>{inline?"Close inline search":"Use inline search"}</button>
  </div>}
  {mode==="worldwide"&&inline&&<SearchBar key={currency} currency={currency} onFailure={handleFailure}/>}
  {failed&&mode==="saved"&&<p role="status" className="text-sm text-[var(--text-soft)]">Worldwide search did not load. Open the booking site to search any supported destination.</p>}
  {mode==="saved"&&<>{fallbackKind==="saved"&&fallback&&<p className="text-sm text-[var(--text-soft)]">Or search saved destinations below.</p>}{fallback}</>}
 </div>;
}
