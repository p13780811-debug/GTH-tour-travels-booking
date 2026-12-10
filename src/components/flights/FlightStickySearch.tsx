"use client";
import {useEffect,useRef,useState} from "react";
import {CalendarDays,Plane,Users,ArrowDown,Pencil} from "lucide-react";
import {tripFlightSearchHref} from "@/lib/travel/trip-direct-affiliate";
import type {FlightComparison} from "@/lib/flights/partner-comparison";
type Props={context:FlightComparison|null;path:"/flights"|"/app/flights";hasArrival:boolean;originName?:string;destinationName?:string};
export default function FlightStickySearch({context,path,hasArrival,originName,destinationName}:Props){
 const [offset,setOffset]=useState(0);
 const [pinned,setPinned]=useState<{left:number;width:number;height:number}|null>(null);
 const anchor=useRef<HTMLDivElement>(null);
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const selector=path==="/app/flights"?"[data-marketplace-header]":"[data-gth-shared-nav]";
  const header=document.querySelector<HTMLElement>(selector);
  let frame=0;
  const update=()=>{
   frame=0;
   // A display:none anchor has no layout box; never reserve mobile space.
   if(!anchor.current?.getClientRects().length){setPinned(null);setOffset(0);return;}
   const rect=header?.getBoundingClientRect();
   const top=rect&&rect.top<=1&&rect.bottom>0?Math.ceil(rect.bottom):0;
   setOffset(top);
   const slot=anchor.current?.getBoundingClientRect(),bar=ref.current?.getBoundingClientRect();
   if(slot&&bar)setPinned(slot.top<top?{left:slot.left,width:slot.width,height:bar.height}:null);
  };
  const schedule=()=>{if(!frame)frame=window.requestAnimationFrame(update);};
  const observer=new ResizeObserver(schedule);
  if(header)observer.observe(header);if(ref.current)observer.observe(ref.current);
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);
  update();
  return()=>{observer.disconnect();window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);if(frame)window.cancelAnimationFrame(frame);};
 },[path]);
 const fields=context?new URLSearchParams({origin:context.origin,destination:context.destination,departDate:context.departDate,people:context.people,...(context.returnDate?{returnDate:context.returnDate}:{}),...(context.currency?{currency:context.currency}:{})}):null;
 const edit=fields?path+"?"+fields+"#flight-comparison":"#flight-search";
 const directCompare=context?tripFlightSearchHref(context.origin,context.destination,context.departDate,context.people,new Date(),context.returnDate):null;
 const compare=directCompare??(fields?path+"?"+new URLSearchParams({...Object.fromEntries(fields),engine:"trip"})+"#flight-comparison":"#flight-search");
 return <div ref={anchor} className="hidden md:block" style={pinned?{minHeight:pinned.height+12}:undefined}><div ref={ref} data-flight-sticky="true" style={pinned?{position:"fixed",top:offset,left:pinned.left,width:pinned.width}:{top:offset}} className="sticky z-30 mb-3 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--card)] p-2 shadow-sm sm:p-3">
  <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
   <div className="min-w-0 flex-1">
    <p className="flex items-center gap-2 text-sm font-bold"><Plane size={16} aria-hidden="true" className="shrink-0 text-[var(--gold)]"/><span title={[originName,destinationName].filter(Boolean).join(" → ")}>{context?context.origin+" → "+context.destination:"Your flight search"}</span></p>
    {originName&&destinationName&&<p className="truncate text-xs text-[var(--text-soft)]">{originName} → {destinationName}</p>}
    {context&&<p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-soft)]"><span className="inline-flex items-center gap-1"><CalendarDays size={13} aria-hidden="true"/><time dateTime={context.departDate}>{context.departDate}</time>{context.returnDate&&<> – <time dateTime={context.returnDate}>{context.returnDate}</time></>}</span><span className="inline-flex items-center gap-1"><Users size={13} aria-hidden="true"/>{context.people} adult(s) · Economy</span></p>}
   </div>
   <a href={edit} className="gth-btn-gold inline-flex min-h-11 shrink-0 items-center justify-center gap-1 px-3 text-xs font-semibold sm:text-sm"><Pencil size={14} aria-hidden="true"/>Edit search</a>
   <a href={compare} {...(directCompare?{target:"_blank",rel:"noopener noreferrer sponsored"}:{})} className="gth-btn inline-flex min-h-11 shrink-0 items-center px-3 text-xs font-semibold sm:text-sm">Compare Fares</a>
   {hasArrival&&<a href="#flight-arrival-marketplace" className="gth-btn inline-flex min-h-11 shrink-0 items-center gap-1 px-3 text-xs font-semibold sm:text-sm">Arrival services<ArrowDown size={14} aria-hidden="true"/></a>}
  </div>
 </div></div>;
}
