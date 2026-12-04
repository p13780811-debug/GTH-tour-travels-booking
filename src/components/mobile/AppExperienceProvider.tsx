"use client";
import {createContext,useContext,useState,type MouseEvent,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import dynamic from "next/dynamic";
import Image from "next/image";
import MediaCredits from "@/components/media/MediaCredits";
import {appPhotoSelection} from "@/lib/media/appMedia";
import Link from "next/link";
import {ArrowUpRight,FileText,Hotel,Building2,MapPin} from "lucide-react";
import type {MobileDiscoveryItem,MobileDiscoveryKind} from "@/lib/mobile/discovery";
import {mobileAppHref} from "@/lib/mobile/routes";
import {validResearchEntry} from "@/lib/mobile/research-board";
import {missionContext,type MissionContext,type MissionPurpose} from "@/lib/mobile/mission-context";
import {UNKNOWN_APP_AREA,cleanAppArea,appAreaParams,type AppArea,type AppPlace} from "@/lib/mobile/app-area";
import type {SupplierProduct} from "@/lib/tours/supplier-products";
import AppSheet from "./AppSheet";
import AppSaveRecord from "./AppSaveRecord";
import AppJourneyStrip from "./AppJourneyStrip";
import AppTrustLine from "./AppTrustLine";
import useAppDisplay from "./useAppDisplay";
import {rememberContinuation} from "@/lib/mobile/continuation";

const MissionContent=dynamic(()=>import("./AppMissionContent"),{loading:()=> <p role="status">Opening your trip planner…</p>});
type Selection={kind:"area"}|{kind:"place";place:AppPlace}|{kind:"mission";goal:MissionContext}|{kind:"record";item:MobileDiscoveryItem;recordKind:MobileDiscoveryKind}|{kind:"product";product:SupplierProduct};
type Actions={area:AppArea;countries:readonly {code:string;name:string}[];chooseArea:()=>void;place:(place:AppPlace)=>void;mission:(purpose:MissionPurpose,target?:AppArea)=>void;record:(item:MobileDiscoveryItem,kind:MobileDiscoveryKind)=>boolean;product:(item:SupplierProduct)=>void};
const Experience=createContext<Actions|null>(null);
export const useAppExperience=()=>useContext(Experience);
export const plainTap=(event:MouseEvent)=>event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey;

/** One native sheet, using already-loaded record data. A preview never reads
 * Supabase or asks the supplier to price a room, flight or experience. */
export default function AppExperienceProvider({children,area=UNKNOWN_APP_AREA,countries=[]}:{children:ReactNode;area?:AppArea;countries?:readonly {code:string;name:string}[]}){
 const router=useRouter();
 const [selection,setSelection]=useState<Selection|null>(null);
 const close=()=>setSelection(null);
 const actions:Actions={
  area,countries,chooseArea:()=>setSelection({kind:"area"}),
  place:place=>{setSelection({kind:"place",place});const [path,query=""]=place.href.split("?",2);rememberContinuation(path,query);},
  mission:(purpose,target)=>{const goal=missionContext(target||area,purpose);setSelection(goal?{kind:"mission",goal}:{kind:"area"});if(goal){rememberContinuation("/app",new URLSearchParams({country:goal.country,city:goal.city,mission:purpose}).toString());}},
  record:(item,recordKind)=>{
   const href=mobileAppHref(item.href);
   if(!validResearchEntry({kind:recordKind,href,title:item.title,subtitle:item.subtitle,addedAt:Date.now()}))return false;
   setSelection({kind:"record",item:{...item,href},recordKind});rememberContinuation(href,"");return true;
  },
  product:product=>setSelection({kind:"product",product}),
 };
 const title=selection?.kind==="area"?"Your area":selection?.kind==="mission"?selection.goal.title:selection?.kind==="product"?"Experience preview":"Quick preview";
 return <Experience.Provider value={actions}>{children}<AppSheet open={selection!==null} title={title} onClose={close}>
  <div onClickCapture={event=>{const anchor=(event.target as HTMLElement).closest?.("a");if(plainTap(event)&&anchor?.getAttribute("href")?.startsWith("/")&&anchor.getAttribute("target")!=="_blank")close();}}>{selection?.kind==="area"?<AreaPicker area={area} countries={countries} onApply={next=>{close();router.push("/app?"+appAreaParams(next));}}/>:
   selection?.kind==="mission"?<MissionContent key={selection.goal.city+selection.goal.country+selection.goal.purpose} goal={selection.goal} originArea={area}/>:
   selection?.kind==="place"?<PlacePreview place={selection.place} onContinue={close} onPlan={()=>actions.mission("stay",{country:selection.place.country,city:selection.place.name,source:"selected"})}/>:
   selection?.kind==="record"?<RecordPreview item={selection.item} kind={selection.recordKind} onContinue={close}/>:
   selection?.kind==="product"?<ProductPreview product={selection.product}/>:null}</div>
 </AppSheet></Experience.Provider>;
}
export function AppMissionTrigger({purpose="stay",children,className}:{purpose?:MissionPurpose;children:ReactNode;className?:string}){
 const experience=useAppExperience();
 const {ready}=useAppDisplay();
 return <button type="button" disabled={!ready} aria-haspopup="dialog" className={className} onClick={()=>experience?.mission(purpose)}>{children}</button>;
}
export function AppPreviewLink({item,kind="destination",children,className}:{item:MobileDiscoveryItem;kind?:MobileDiscoveryKind;children:ReactNode;className?:string}){
 const experience=useAppExperience();
 return <Link href={mobileAppHref(item.href)} prefetch={false} aria-label={`Explore ${item.title}`} aria-haspopup={experience?"dialog":undefined} className={className} onClick={event=>{if(plainTap(event)&&experience?.record(item,kind))event.preventDefault();}}>{children}</Link>;
}
export function AppPlaceLink({place,children,className}:{place:AppPlace;children:ReactNode;className?:string}){
 const experience=useAppExperience();
 return <Link href={place.href} prefetch={false} aria-label={`Explore ${place.name}`} aria-haspopup={experience?"dialog":undefined} className={className} onClick={event=>{if(plainTap(event)&&experience){event.preventDefault();experience.place(place);}}}>{children}</Link>;
}
export function AppAreaTrigger({className}:{className?:string}){
 const experience=useAppExperience();
 const {ready}=useAppDisplay();
 const area=experience?.area,country=experience?.countries.find(item=>item.code===area?.country)?.name;
 return <button type="button" disabled={!ready} aria-label="Choose your area" aria-haspopup="dialog" onClick={()=>experience?.chooseArea()} title={area?.city||country||"Choose area"} className={className}><MapPin size={14} className="shrink-0" aria-hidden="true"/><span className="line-clamp-2 min-w-0 break-words whitespace-normal text-left leading-tight">{area?.city||country||"Choose area"}</span></button>;
}
function AreaPicker({area,countries,onApply}:{area:AppArea;countries:readonly {code:string;name:string}[];onApply:(area:AppArea)=>void}){
 const [country,setCountry]=useState(area.country),[city,setCity]=useState(area.city),[error,setError]=useState("");
 return <form onSubmit={event=>{event.preventDefault();const next=cleanAppArea(country,city,"selected");if(!next||!countries.some(item=>item.code===next.country)){setError("Choose a country and a valid optional city.");return;}onApply(next);}}>
  <p className="text-xs leading-5 text-[var(--text-soft)]">Your network supplies an approximate area when available. Choose a city to see its services first, then its country and global options. No GPS permission or paid location lookup is used.</p>
  <label className="mt-4 block text-xs font-semibold">Country<select aria-label="Country" value={country} required onChange={event=>{setCountry(event.target.value);setCity("");}} className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] scheme-light dark:scheme-dark"><option value="">Choose country</option>{countries.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
  <label className="mt-4 block text-xs font-semibold">City (optional)<input value={city} maxLength={80} onChange={event=>setCity(event.target.value)} autoComplete="address-level2" className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"/></label>
  {error&&<p role="alert" className="mt-2 text-xs">{error}</p>}
  <button className="gth-btn-gold mt-4 inline-flex min-h-11 w-full items-center justify-center px-4 text-sm font-semibold">Explore this area</button>
  <Link href="/app" prefetch={false} className="mt-3 inline-flex min-h-11 items-center text-xs underline">Use my network area</Link>
 </form>;
}
function PlacePreview({place,onContinue,onPlan}:{place:AppPlace;onContinue:()=>void;onPlan:()=>void}){
 return <div>{place.image&&<div className="relative h-40 overflow-hidden rounded-2xl"><Image src={place.image} alt={place.name+" city view"} fill unoptimized sizes="500px" className="object-cover"/></div>}<MediaCredits selections={[appPhotoSelection(place.image)]}/><h3 className="mt-4 text-lg font-semibold">{place.name}</h3><p className="mt-1 text-xs text-[var(--text-soft)]">{place.country} · Explore city services</p><AppJourneyStrip city={place.name} countryCode={place.country}/><button type="button" onClick={onPlan} className="gth-btn-gold inline-flex min-h-11 w-full items-center justify-center px-3 text-sm font-semibold">Build a city plan</button><Link href={place.href} prefetch={false} onClick={onContinue} className="mt-3 inline-flex min-h-11 items-center text-xs underline">Open the destination collection</Link><AppTrustLine/></div>;
}
const ICONS={destination:MapPin,hotel:Hotel,property:Building2,tender:FileText};
function RecordPreview({item,kind,onContinue}:{item:MobileDiscoveryItem;kind:MobileDiscoveryKind;onContinue:()=>void}){
 const Icon=ICONS[kind];
 return <div>
  {item.image?<div className="relative h-40 overflow-hidden rounded-2xl bg-[var(--bg)]"><Image src={item.image} alt="" fill unoptimized sizes="500px" className="object-cover"/></div>:<div className="flex h-20 items-center justify-center rounded-xl bg-[var(--bg)]"><Icon size={28} className="text-[var(--text-soft)]" aria-hidden="true"/></div>}
  <MediaCredits selections={[appPhotoSelection(item.image)]}/><p className="mt-4 text-xs text-[var(--text-soft)]">{item.subtitle}</p><h3 className="mt-1 text-lg font-semibold leading-snug">{item.title}</h3>
  <p data-source-fact className="mt-2 text-sm text-[var(--text-soft)]">{item.detail}</p>
  {kind==="destination"&&<AppJourneyStrip city={item.title} countryCode={item.countryCode}/>}
  <div className="mt-4 flex flex-wrap gap-2"><AppSaveRecord kind={kind} href={item.href} title={item.title} subtitle={item.subtitle}/><Link href={item.href} prefetch={false} onClick={onContinue} className="gth-btn-gold inline-flex min-h-11 flex-1 items-center justify-center gap-2 px-4 text-xs font-semibold">{kind==="tender"?"Read full notice":kind==="property"?"Review property record":kind==="hotel"?"View property details":"Open destination guide"}<ArrowUpRight size={15} aria-hidden="true"/></Link></div>
  <p className="mt-3 text-[11px] leading-5 text-[var(--text-soft)]">{kind==="hotel"?"This directory record does not confirm room availability or a nightly rate.":kind==="property"?"A registry entry is not proof of current availability, ownership or investment returns.":kind==="tender"?"The full notice contains its source link. The issuing authority confirms documents, deadlines and eligibility.":"A city guide is a planning starting point; check dates and booking details with each provider."}</p>
  <AppTrustLine source={kind==="property"||kind==="tender"}/>
 </div>;
}
function ProductPreview({product}:{product:SupplierProduct}){
 const [failed,setFailed]=useState(false);
 const price=product.price===null?"Check current price":new Intl.NumberFormat("en",{style:"currency",currency:product.currency}).format(product.price);
 return <div>
  {!failed&&<img src={product.image} alt={product.title} width={640} height={400} onError={()=>setFailed(true)} className="aspect-[16/10] w-full rounded-2xl object-cover"/>}
  <p className="mt-3 text-xs text-[var(--text-soft)]">{product.city.name}, {product.city.country}</p><h3 className="mt-1 text-lg font-semibold">{product.title}</h3>
  <p className="mt-3 text-lg font-semibold tabular-nums">{price}</p><p className="text-xs leading-5 text-[var(--text-soft)]">Supplier-listed {product.currency} price from the existing catalogue snapshot. Select a date to confirm the final total.</p>
  <p className="mt-2 text-xs text-[var(--text-soft)]">{product.kind==="audio-tour"?"Self-guided audio tour":product.admissionOnly?"Attraction admission":"Ticket / audio experience"}</p>
  <a href={product.href} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm font-semibold">View booking options <ArrowUpRight size={15} aria-hidden="true"/></a><AppTrustLine/>
 </div>;
}
