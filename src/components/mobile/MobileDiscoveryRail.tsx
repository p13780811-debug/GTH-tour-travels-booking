"use client";

import {useId,useMemo,useRef} from "react";
import AppRecordPhoto from "./AppRecordPhoto";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import MediaCredits from "@/components/media/MediaCredits";
import {appCityPhoto,appPhotoSelection} from "@/lib/media/appMedia";
import {isIllustrativeVisual} from "@/lib/destinations/visual-media";
import Link from "next/link";
import {ArrowUpRight,Building2,ChevronLeft,ChevronRight,FileSearch,Hotel,MapPin} from "lucide-react";
import type {MobileDiscoveryItem,MobileDiscoveryKind} from "@/lib/mobile/discovery";
import {mobileAppHref} from "@/lib/mobile/routes";
import {plainTap,useAppExperience} from "./AppExperienceProvider";
import AppSaveRecord from "@/components/mobile/AppSaveRecord";

const PLACEHOLDER={destination:MapPin,hotel:Hotel,property:Building2,tender:FileSearch};
const labels:Record<MobileDiscoveryKind,string>={destination:"Destination guide",hotel:"Directory listing",property:"Property record",tender:"Official notice"};
/** One source-backed card system: swipe rails on Home, grids and notice lists inside. */
export default function MobileDiscoveryRail({heading,description,href,items,kind,appLinks=false,layout="carousel"}:{
 heading:string;description:string;href:string;items:MobileDiscoveryItem[];kind:MobileDiscoveryKind;appLinks?:boolean;layout?:"carousel"|"grid"|"list";
}){
 const experience=useAppExperience();
 const rail=useRef<HTMLDivElement>(null);
 const id=useId(),Icon=PLACEHOLDER[kind],carousel=layout==="carousel";
 const pictures=useMemo(()=>{
  const session=createMediaResolverSession();
  return new Map(items.map(item=>[item.href,session.claimExisting("record:"+item.href,[kind==="destination"?appCityPhoto(item.title,item.countryCode||""):item.image&&!isIllustrativeVisual(item.image)?item.image:null])]));
 },[items,kind]);
 const destination=appLinks?mobileAppHref(href):href;
 function move(direction:-1|1){
  const el=rail.current;if(!el)return;
  const amount=(el.querySelector<HTMLElement>("article")?.offsetWidth??175)+12;
  el.scrollBy({left:direction*amount*2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 return <section aria-labelledby={id} className="gth-app-rail min-w-0 py-3">
  <div className="gth-app-rail-heading mb-3 flex items-center justify-between gap-3 px-4"><div><h2 id={id} className="text-base! font-semibold!">{heading}</h2><p className="mt-1 text-[11px] leading-4 text-[var(--text-soft)]">{description}</p></div>
   <Link prefetch={appLinks?false:undefined} href={destination} aria-label={"View all "+heading}>View all <ArrowUpRight size={15} aria-hidden="true"/></Link>
  </div>
  {items.length===0?<div className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3"><Icon size={24} aria-hidden="true"/><p>No verified records to preview yet. Explore the full listings for current results.</p></div>:<>
   <div ref={rail} role="region" aria-roledescription={carousel?"carousel":undefined} aria-label={heading+(carousel?" — swipe horizontally":" listings")}
    tabIndex={carousel?0:undefined} className={carousel?"gth-app-rail-track flex snap-x snap-mandatory gap-3 overflow-x-auto scrollbar-hide touch-auto px-4 pb-3":layout==="grid"?"gth-app-records-grid grid grid-cols-2 gap-3 px-4 sm:grid-cols-3":"gth-app-records-list grid gap-3 px-4 sm:grid-cols-2"}>
    {items.map((item,i)=><article key={kind==="destination"?item.href:item.id} role="group" aria-roledescription={carousel?"slide":undefined} aria-label={String(i+1)+" of "+items.length} className={"gth-app-record flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow)] "+(carousel?"w-[44vw] min-w-[144px] max-w-[218px] shrink-0 snap-start":"")}>
     <Link prefetch={appLinks?false:undefined} className={"flex flex-1 "+(layout==="list"?"flex-row":"flex-col")} href={appLinks?mobileAppHref(item.href):item.href} aria-label={"Explore "+item.title} aria-haspopup={appLinks&&experience?"dialog":undefined} onClick={event=>{if(appLinks&&plainTap(event)&&experience?.record({...item,image:pictures.get(item.href)??null},kind))event.preventDefault();}}>
      <div className={"gth-app-record-visual relative shrink-0 overflow-hidden bg-[var(--bg-soft)] "+(layout==="list"?"w-20":"aspect-[16/10] w-full")}>
       {kind==="tender"?<div className="gth-app-record-placeholder flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-xs text-[var(--text-soft)]"><FileSearch size={30} strokeWidth={1.4} aria-hidden="true"/><span data-source-fact>{item.detail||"Procurement notice"}</span></div>:
        <AppRecordPhoto source={pictures.get(item.href)??null} title={item.title}/>}
       {!item.image&&kind==="hotel"&&<span className="sr-only">No licensed photo of this listing</span>}
       {kind!=="tender"&&<span className="gth-app-record-label absolute bottom-2 left-2 rounded-md bg-[var(--card-strong)] px-2 py-1 text-[10px] text-[var(--text)]">{kind==="destination"?"City guide"+(item.countryCode?" · "+item.countryCode:""):kind==="property"?"Property record":labels[kind]}</span>}
      </div>
      <div className="gth-app-record-body flex min-w-0 flex-1 flex-col gap-2 p-3"><h3 className="line-clamp-2 min-h-9 text-sm! font-semibold! leading-snug!">{item.title}</h3><p className="line-clamp-1 text-xs text-[var(--text-soft)]">{item.subtitle||labels[kind]}</p>{kind!=="tender"&&<p className="line-clamp-1 tabular-nums text-xs text-[var(--text-soft)]">{item.detail}</p>}
       <span className="gth-app-record-action mt-auto inline-flex items-center justify-between gap-1 pt-2 text-xs font-semibold text-[var(--text)]">{kind==="tender"?"Review opportunity":kind==="property"?"Explore property":kind==="hotel"?"Explore stay":"Discover destination"}<ArrowUpRight size={14} aria-hidden="true"/></span>
      </div>
     </Link>
     {appLinks&&<div className="gth-app-record-save px-3 pb-3"><AppSaveRecord kind={kind} href={mobileAppHref(item.href)} title={item.title} subtitle={item.subtitle||item.detail}/></div>}
    </article>)}
    {carousel&&<Link prefetch={appLinks?false:undefined} href={destination} className="gth-app-record gth-app-section flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow)] mx-auto w-full max-w-6xl px-4 py-3"><ArrowUpRight size={25} aria-hidden="true"/> View all {heading.toLowerCase()}</Link>}
   </div>
   {carousel&&<div className="gth-app-rail-footer flex items-center justify-between gap-2 px-4 text-[10px] text-[var(--text-soft)]"><p>Swipe to explore · {items.length} previews</p><div>
    <button className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--border)]" type="button" onClick={()=>move(-1)} aria-label={"Scroll "+heading+" left"}><ChevronLeft size={16} aria-hidden="true"/></button>
    <button className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--border)]" type="button" onClick={()=>move(1)} aria-label={"Scroll "+heading+" right"}><ChevronRight size={16} aria-hidden="true"/></button>
   </div></div>}
  <div className="px-4"><MediaCredits selections={[...pictures.values()].map(appPhotoSelection)}/></div>
  </>}
 </section>;
}
