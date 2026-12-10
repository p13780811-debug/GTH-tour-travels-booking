import "server-only";
import Link from "next/link";
import {unstable_cache} from "next/cache";
import {ArrowUpRight} from "lucide-react";
import {destinationPartnerCatalog,destinationExperienceLinks} from "@/lib/tours/destination-partner-catalog";
import {loadPersistedSupplierProducts} from "@/lib/tours/persisted-inventory";
import {destinationSupplierIdentity,matchesDestinationSupplierCity} from "@/lib/tours/destination-supplier-identity";
import {parseTourFilters} from "@/lib/tours/discovery";
import {listPlaces} from "@/lib/travel/osmAttractions";
import {osmPlacePath,validOsmPlace} from "@/lib/travel/osm-place";
import {distinctPickImage,isIllustrativeVisual} from "@/lib/destinations/visual-media";
import DiscoveryCardPhoto from "@/components/destination/DiscoveryCardPhoto";
import type {ArrivalAirport} from "@/lib/flights/arrival-marketplace";

type Card={id:string;title:string;href:string;image:string|null;detail:string};
const normalize=(value:string)=>value.normalize("NFKC").trim().toLowerCase();
const cachedPlaces=unstable_cache(async(city:string,country:string)=>listPlaces({city,country,limit:8}),["flight-arrival-mapped-attractions-v1"],{revalidate:86400});
const cachedProducts=unstable_cache(async(city:string,country:string,mode:"/tours"|"/activities")=>{
 const parsed=parseTourFilters({city});
 if(!parsed.ok||!parsed.filters.city)return [];
 return loadPersistedSupplierProducts(parsed.filters,mode,country);
},["flight-arrival-persisted-experiences-v1"],{revalidate:900});
const action="gth-btn inline-flex min-h-11 items-center gap-2 px-3 text-sm";
function regionName(code:string){try{return new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(code)??null;}catch{return null;}}
function productCards(items:Awaited<ReturnType<typeof cachedProducts>>,identity:ReturnType<typeof destinationSupplierIdentity>):Card[]{
 return items.filter(p=>matchesDestinationSupplierCity(identity,p.city)).map(p=>({id:"wgt-"+p.id,title:p.title,href:p.href,image:p.image,detail:"Check dates and availability on the booking page"}));
}
export default async function FlightArrivalDiscovery({airport,activitiesHref}:{airport:ArrivalAirport;activitiesHref:string|null}){
 const {city,countryCode}=airport;
 if(!city||!regionName(countryCode))return <p className="text-sm text-[var(--text-soft)]">Exact city information is unavailable for {airport.code}; browse airport-specific services below.</p>;
 const country=regionName(countryCode)!;
 const identity=destinationSupplierIdentity(city,country);
 const [catalog,tours,activities,places]=await Promise.allSettled([
  destinationPartnerCatalog(city,country),
  cachedProducts(identity.city,identity.country!,"/tours"),
  cachedProducts(identity.city,identity.country!,"/activities"),
  cachedPlaces(city,countryCode),
 ]);
 const approved=catalog.status==="fulfilled"?catalog.value:{tours:[],activities:[]};
 const mapped:Card[]=places.status==="fulfilled"?places.value.items.filter(p=>validOsmPlace(p)&&p.country_code===countryCode&&p.city&&normalize(p.city)===normalize(city)).flatMap(p=>{
  const href=osmPlacePath(p.source_id);
  return href?[{id:p.source_id,title:p.name,href,image:null,detail:"Mapped attraction · visitor guide"}]:[];
 }):[];
 const links=(kind:"tours"|"activities")=>{if(airport.code==="DPS"&&countryCode==="ID"&&activitiesHref)return activitiesHref;const l=destinationExperienceLinks(city,country,kind);return l.klook??l.guide;};
 const sections=[
  {id:"tours",title:"Tours in "+city,items:[...productCards(tours.status==="fulfilled"?tours.value:[],identity),...approved.tours],href:links("tours")},
  {id:"activities",title:"Activities in "+city,items:[...productCards(activities.status==="fulfilled"?activities.value:[],identity),...approved.activities],href:links("activities")},
  {id:"attractions",title:"Attractions in "+city,items:mapped,href:"/attractions?"+new URLSearchParams({city,country:countryCode})},
 ];
 const seenPhotos=new Set<string>(),seenIds=new Set<string>();
 return <div className="space-y-4" data-flight-arrival-discovery="true">{sections.map(section=>{
  const items=section.items.filter(item=>{if(seenIds.has(item.id))return false;seenIds.add(item.id);return true;}).slice(0,4);
  return <section key={section.id} id={"flight-arrival-"+section.id} className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
   <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-semibold">{section.title}</h3><a className={action} href={section.href} {...(section.href.startsWith("/")?{}:{target:"_blank",rel:"noopener noreferrer sponsored"})}>View all {section.id}<ArrowUpRight size={14}/></a></div>
   {items.length?<div className="mt-3 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto pb-2" aria-label={section.title+" cards"}>{items.map(item=>{
    const photo=item.image&&!isIllustrativeVisual(item.image)?distinctPickImage(item.image,seenPhotos):null;
    const external=!item.href.startsWith("/");
    return <article key={item.id} className="flex w-[min(76vw,252px)] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] sm:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]">
     {photo&&<div className="relative aspect-[16/10] overflow-hidden empty:hidden"><DiscoveryCardPhoto source={photo} title={item.title}/></div>}
     <div className="flex flex-1 flex-col gap-2 p-3"><h4 className="text-sm font-semibold">{item.title}</h4><p className="text-xs text-[var(--text-soft)]">{section.id==="attractions"?item.detail:"Check dates and availability on the booking page"}</p>{external?<a href={item.href} className={action+" mt-auto"} target="_blank" rel="noopener noreferrer sponsored">View details<ArrowUpRight size={14}/></a>:<Link prefetch={false} href={item.href} className={action+" mt-auto"}>View guide</Link>}</div>
    </article>;
   })}</div>:<p className="mt-3 text-sm text-[var(--text-soft)]">No verified cards available for this exact destination. Browse the matching destination collection above.</p>}
  </section>;
 })}</div>;
}
