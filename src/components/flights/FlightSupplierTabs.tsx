"use client";
import {useRef,useState,useSyncExternalStore,type KeyboardEvent,type ReactNode} from "react";
import Link from "next/link";
import type {ComparisonSurface,FlightComparison,flightComparisonLinks} from "@/lib/flights/partner-comparison";

const subscribeToHydration=()=>()=>{};
const ids=["aviasales","twelveGo","tripCom","nuitee"] as const;
type Supplier=typeof ids[number];
const names:Record<Supplier,string>={aviasales:"Aviasales",twelveGo:"12Go",tripCom:"Trip.com",nuitee:"Nuitée"};
type Links=ReturnType<typeof flightComparisonLinks>&{tripCom:string|null};

export default function FlightSupplierTabs({context,links,surface,children}:{
 context:FlightComparison; links:Links|null; surface:ComparisonSurface; children:ReactNode;
}){
 // The server paints the comparison immediately, but input must wait for React.
 const interactive=useSyncExternalStore(subscribeToHydration,()=>true,()=>false);
 const [selected,select]=useState<Supplier>("aviasales");
 const [edited,setEdited]=useState(false);
 const buttons=useRef<Partial<Record<Supplier,HTMLButtonElement|null>>>({});
 function move(event:KeyboardEvent<HTMLButtonElement>,current:Supplier){
  const index=ids.indexOf(current);
  const next=event.key==="Home"?ids[0]:event.key==="End"?ids[ids.length-1]:
   event.key==="ArrowRight"?ids[(index+1)%ids.length]:event.key==="ArrowLeft"?ids[(index+ids.length-1)%ids.length]:null;
  if(next){event.preventDefault();select(next);buttons.current[next]?.focus();}
 }
 const ready=edited?null:links;
 const notes:Record<Supplier,string>={
  aviasales:"Uses the selected airports, trip dates and traveler count. Confirm currency and the final total on Aviasales.",
  twelveGo:ready?.twelveGo?"Regional departure search. Confirm airports and travelers with 12Go; return date and preferred currency do not carry over.":"No verified regional flight link for this airport pair.",
  tripCom:context.returnDate?"A prefilled Trip.com round-trip search is not verified. Your return date stays here; we won’t open a one-way search for a round trip.":"Uses the one-way route, departure date and travelers. Confirm currency and the final total on Trip.com.",
  nuitee:"Nuitée flight search has no verified direct itinerary link here. The hotel booking site is not a flight result.",
 };
 return <div className="mt-4">
  <fieldset disabled={!interactive} className="m-0 min-w-0 border-0 p-0" aria-busy={!interactive} onChange={()=>setEdited(true)} onInput={()=>setEdited(true)}>{children}</fieldset>
  <div className="mt-5">
   {ready&&<p className="mb-3 break-words text-sm font-semibold">Itinerary: {context.origin} to {context.destination} · {context.departDate}{context.returnDate?" to "+context.returnDate:" · One way"} · {context.people} traveler{context.people==="1"?"":"s"}{context.currency?" · "+context.currency+" preferred":""}</p>}
   {edited&&links&&<p role="status" className="mb-3 text-sm">Itinerary edited. Select Compare flights to refresh all links.</p>}
   <div role="tablist" aria-label="Flight booking suppliers" className="flex flex-wrap gap-2">
    {ids.map(id=><button key={id} type="button" role="tab" disabled={!interactive} id={"flight-tab-"+id}
     aria-selected={selected===id} aria-controls={"flight-panel-"+id} tabIndex={selected===id?0:-1}
     ref={button=>{buttons.current[id]=button;}} onClick={()=>select(id)} onKeyDown={event=>move(event,id)}
     className={(selected===id?"gth-btn-gold":"gth-btn")+" min-h-11 rounded-xl px-3 text-sm font-semibold"}>{names[id]}</button>)}
   </div>
   {ids.map(id=>{
    const href=ready&&id!=="nuitee"?ready[id]:null;
    return <section key={id} role="tabpanel" tabIndex={0} id={"flight-panel-"+id} aria-labelledby={"flight-tab-"+id}
     hidden={selected!==id} className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
     <p className="text-sm">{id==="nuitee"||ready?notes[id]:"Enter your itinerary and select Compare flights."}</p>
     {href&&<a href={href} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn mt-3 inline-flex min-h-11 items-center rounded-xl px-3"
      aria-label={"Check fares on "+names[id]+" (opens in a new tab)"}>Check fares on {names[id]} ↗</a>}
     {id==="twelveGo"&&<p className="mt-2 text-xs text-[var(--text-soft)]">Powered by 12Go.</p>}
    </section>;
   })}
   {ready&&<Link href={ready.otherSurface} className="mt-3 inline-flex min-h-11 items-center text-sm underline">{surface==="app"?"Open this comparison on the website":"Open this comparison in GTH PRO App"}</Link>}
  </div>
 </div>;
}
