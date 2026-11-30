"use client";
import {useEffect,useId,useRef,useState} from "react";
import {ArrowUpRight} from "lucide-react";
import {tripDirectHref} from "@/lib/travel/trip-direct-affiliate";
import {defaultTripWidget,tripWidgetFits,tripWidgets,type TripWidgetKey} from "@/lib/travel/trip-affiliate-widgets";

const options:readonly TripWidgetKey[]=["banner","compact","panel","large"];
/** Only one supplier iframe is mounted. No polling, click simulation, automatic
 * reload or iframe resizing that crops supplier search controls. */
export default function TripAffiliateWidgets({tools=false}:{tools?:boolean}){
 const id=useId(),host=useRef<HTMLDivElement>(null);
 const [width,setWidth]=useState(0),[selected,setSelected]=useState<TripWidgetKey|null>(null);
 const [inView,setInView]=useState(false);
 useEffect(()=>{
  const node=host.current;if(!node)return;
  const measure=()=>setWidth(Math.floor(node.clientWidth));
  measure();
  const resize=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure);
  resize?.observe(node);window.addEventListener("resize",measure);
  const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){setInView(true);observer?.disconnect();}
  },{rootMargin:"100px"});
  if(observer)observer.observe(node);else setInView(true);
  return()=>{resize?.disconnect();observer?.disconnect();window.removeEventListener("resize",measure);};
 },[]);
 const active=selected&&tripWidgetFits(selected,width)?selected:defaultTripWidget(width);
 const widget=active?tripWidgets[active]:null;
 return <section aria-labelledby={id} data-trip-affiliate="true" className="mx-auto w-full max-w-7xl min-w-0 px-4 py-4 text-[var(--text)] sm:px-6">
  <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
   <div className="flex flex-wrap items-center justify-between gap-2">
    <h2 id={id} className="text-sm font-semibold text-[var(--gold)]">Trip.com · Partner offers</h2>
    <a href={tripDirectHref("hotels")!} target="_blank" rel="sponsored nofollow noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[var(--gold)]">Browse hotels directly <ArrowUpRight size={14} aria-hidden="true"/></a>
   </div>
   {tools&&<div role="group" aria-label="Trip.com widget format" className="mb-3 flex flex-wrap gap-2">
    {options.map(key=><button key={key} type="button" disabled={!tripWidgetFits(key,width)} aria-pressed={active===key} onClick={()=>{setSelected(key);setInView(true);}} className={"min-h-11 rounded-xl border px-3 text-xs font-semibold disabled:opacity-50 "+(active===key?"border-[var(--gold)]":"border-[var(--border)]")}>{tripWidgets[key].label}</button>)}
   </div>}
   <div ref={host} className="w-full min-w-0">
    {widget&&<div className="mx-auto overflow-hidden rounded-lg" style={{width:widget.width,height:widget.height}}>
     {inView&&<iframe key={widget.id} id={widget.id} title={"Trip.com "+widget.label} src={widget.src} width={widget.width} height={widget.height} loading="lazy" scrolling="no" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation" className="block border-0"/>}
    </div>}
   </div>
   <p className="mt-2 text-xs leading-5 text-[var(--text-soft)]">Supplier-hosted affiliate content. Trip.com confirms prices, availability and conditions. If the widget cannot display, use the direct hotel link above.{tools&&" Larger formats are available only when they fit your screen."}</p>
  </div>
 </section>;
}
