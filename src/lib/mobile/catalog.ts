import {reviewedDestinationGuide} from "@/lib/destinations/editorial-guide";
import "server-only";
import {createAnonymousPublicClient} from "@/lib/supabase/public-client";
import {createPublicReadShield} from "@/lib/supabase/public-read-shield";
import {destinations} from "@/data/destinations";
import {readMobileDestinations,readMobileDestinationDetail} from "./destination-catalog";
import {parseDestinationCountry} from "@/lib/destinations/country";
import {storedDestinationHref} from "@/lib/destinations/country-identity";
import {destinationGeography} from "@/lib/destinations/geography";
import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import type {MobileDiscoveryItem} from "./discovery";
import {mobileAppHref,type MobileSection} from "./routes";
import {readPublicProjectForPage} from "@/lib/real-estate/public-property-page";
import {safeTenderSource} from "@/lib/tender/catalog";

export type AppListing={
  items:MobileDiscoveryItem[];total:number;page:number;size:number;error:string|null;
};
export type AppQuery={q:string;country:string;category:string;page:number;destination:string;city?:string;closing?:string};
export const HOTEL_CATEGORIES=[
 {id:"",name:"All stays"},{id:"hotel",name:"Hotels"},{id:"guest_house",name:"Guest houses"},
 {id:"hostel",name:"Hostels"},{id:"motel",name:"Motels"},{id:"apartment",name:"Apartments"},
 {id:"resort",name:"Resorts"}
] as const;
export const TENDER_CATEGORIES=[
 {id:"",name:"All sectors"},{id:"works",name:"Construction"},
 {id:"goods",name:"Goods"},{id:"services",name:"Services"},
 {id:"consultancy",name:"Consulting"},{id:"other",name:"Other"}
] as const;
export const PROPERTY_CATEGORIES=[
 {id:"",name:"All types"},{id:"Apartment",name:"Apartments"},
 {id:"Villa",name:"Villas"},{id:"Commercial",name:"Commercial"},
 {id:"Plot",name:"Plots"}
] as const;
const publicDb=createAnonymousPublicClient;
const listShields={hotels:createPublicReadShield({deadlineMs:4500}),property:createPublicReadShield({deadlineMs:4500}),tenders:createPublicReadShield({deadlineMs:4500})};
const detailShields={hotels:createPublicReadShield({deadlineMs:4500}),tenders:createPublicReadShield({deadlineMs:4500})};
const validRows=(value:unknown)=>Array.isArray(value)&&value.length<=PAGE_SIZE&&value.every(row=>row&&typeof row==="object"&&!Array.isArray(row));
const small=(value:unknown,max=90):string=>typeof value==="string"?value.trim().slice(0,max):"";
const localImage=(value:unknown):string|null=>
  typeof value==="string"&&/^\/images\/[a-zA-Z0-9/_-]+\.(?:png|jpg|jpeg|webp)$/.test(value)?value:null;
const iconName=(value:string)=>value.replaceAll("_"," ");
const PAGE_SIZE=24;
const empty=(page:number,message:string):AppListing=>({items:[],total:0,page,size:PAGE_SIZE,error:message});
export function normalizeAppQuery(query:Record<string,string|string[]|undefined>,section?:MobileSection):AppQuery{
 const val=(key:string)=>typeof query[key]==="string"?query[key] as string:"";
 const q=val("q").trim().replace(/[\u0000-\u001f]/g,"").slice(0,70);
 const country=val("country").trim().toUpperCase();
 const category=val("category").trim().slice(0,32);
 const destination=val("destination").trim();
 const p=val("page")||"1";
 const city=val("city").trim().replace(/\s+/gu," ");
 const closing=val("closing");
 return {q,city:/^[\p{L}\p{M}\p{N} .’'-]{1,70}$/u.test(city)?city:"",
  closing:closing==="7"||closing==="30"?closing:"",country:/^[A-Z]{2}$/.test(country)?country:"",
  category:/^[a-zA-Z_]{0,32}$/.test(category)?category:"",
  destination:/^[a-z]+(?:-[a-z]+)*$/.test(destination)?destination:"",page:/^[1-9]\d{0,3}$/.test(p)?Math.min(section==="destinations"?2000:100,Number(p)):1};
}
export function appQueryHref(section:MobileSection,query:AppQuery,overrides:Partial<AppQuery>={}):string{
 const all={...query,...overrides},params=new URLSearchParams();
 if(section==="hotels")params.set("directory","1");
 if(all.q)params.set("q",all.q);
 if(section==="property"&&all.city)params.set("city",all.city);
 if(section==="tenders"&&all.closing)params.set("closing",all.closing);
 if(all.country)params.set("country",all.country);
 if(all.category)params.set("category",all.category);
 if(all.destination)params.set("destination",all.destination);
 if(all.page>1)params.set("page",String(all.page));
 const text=params.toString();
 return "/app/"+section+(text?"?"+text:"");
}
function escapeLike(value:string):string{
 return value.replace(/[\\%_]/g,character=>"\\"+character);
}
export async function listAppRecords(section:MobileSection,query:AppQuery,signal?:AbortSignal):Promise<AppListing>{
 const {page,q,country,category,destination}=query,offset=(page-1)*PAGE_SIZE;
 if(section==="flights"||section==="destinations"){
  if(section==="destinations"){const world=await readMobileDestinations(query,signal);if(world)return world;}
  let all=destinations.filter(x=>!q||x.name.toLowerCase().includes(q.toLowerCase()));
  if(destination)all=all.filter(x=>x.slug===destination);
  if(country)all=all.filter(x=>destinationCountryCode(destinationGeography(x.slug).country)===country);
  const items=all.slice(offset,offset+PAGE_SIZE).map((d):MobileDiscoveryItem=>({
    id:d.slug,title:d.name,subtitle:"Travel destination",detail:"City guide & stays",
    href:mobileAppHref("/destinations/"+d.slug),image:localImage(d.image_url),countryCode:destinationCountryCode(destinationGeography(d.slug).country)
  }));
  return {items,total:all.length,page,size:PAGE_SIZE,error:null};
 }
 signal ??= AbortSignal.timeout(4500);
 const db=publicDb();if(!db)return empty(page,"Service temporarily unavailable");
 try{
  if(section==="hotels"){
   if(category&&!HOTEL_CATEGORIES.some(c=>c.id===category))return empty(page,"Invalid category");
   const select="source_id,name,city,region,category,country_code,extract_country_hint,source_url,source_license";
   let list=db.from("hotel_catalog").select(select,{count:"exact"}).eq("source","osm");
   if(category)list=list.eq("category",category);
   if(country)list=list.or("country_code.eq."+country+",extract_country_hint.eq."+country);
   if(q)list=list.ilike("name","%"+escapeLike(q)+"%");
   if(destination){
    const match=destinations.find(d=>d.slug===destination);
    if(!match)return empty(page,"Destination not found");
    const hint="%"+escapeLike(match.name)+"%";
    // Match published regional names such as North Goa / South Goa as well as Goa.
    list=list.or("city.ilike."+hint+",region.ilike."+hint);
   }
   const response=await listShields.hotels.run(async signal=>{
    const result=await list.order("name",{ascending:true}).order("source_id",{ascending:true})
     .range(offset,offset+PAGE_SIZE-1).abortSignal(signal);
    if(result.error||!validRows(result.data))throw Error("Hotel directory temporarily unavailable");
    return result;
   },signal).catch(()=>null);
   if(!response)return empty(page,"Hotel directory temporarily unavailable");
   const {data,count}=response;
   const items=(data??[]).flatMap((row):MobileDiscoveryItem[]=>{
     if(!/^(node|way|relation)\/[1-9][0-9]{0,18}$/.test(row.source_id)||row.source_url!=="https://www.openstreetmap.org/"+row.source_id||row.source_license!=="ODbL-1.0")return [];
     return [{id:row.source_id,title:small(row.name,110),
       subtitle:"OSM directory · "+iconName(row.category||"hotel"),detail:small(row.city||row.region||"Location not stated"),
       href:"/app/hotels/osm:"+row.source_id.replace("/","-"),image:null}];
   });
   return {items,total:count??items.length,page,size:PAGE_SIZE,error:null};
  }
  if(section==="property"){
   if(category&&!PROPERTY_CATEGORIES.some(c=>c.id===category))return empty(page,"Invalid property category");
   let list=db.from("properties").select("slug,title,city,location,property_type,image",{count:"exact"})
     .not("slug","is",null);
   if(q)list=list.ilike("title","%"+escapeLike(q)+"%");
   if(category)list=list.eq("property_type",category);
   if(query.city)list=list.ilike("city","%"+escapeLike(query.city)+"%");
   const response=await listShields.property.run(async signal=>{
    const result=await list.order("id",{ascending:false}).range(offset,offset+PAGE_SIZE-1).abortSignal(signal);
    if(result.error||!validRows(result.data))throw Error("Property directory temporarily unavailable");
    return result;
   },signal).catch(()=>null);
   if(!response)return empty(page,"Property directory temporarily unavailable");
   const {data,count}=response;
   const items=(data??[]).flatMap((row):MobileDiscoveryItem[]=>{
     if(typeof row.slug!=="string"||!/^[a-z0-9][a-z0-9-]{1,127}$/.test(row.slug))return [];
     return [{id:row.slug,title:small(row.title,110),
       subtitle:small(row.property_type)||"Property",detail:small(row.city||row.location)||"Location on record",
       href:"/app/property/"+row.slug,image:localImage(row.image)}];
   });
   return {items,total:count??items.length,page,size:PAGE_SIZE,error:null};
  }
  if(category&&!TENDER_CATEGORIES.some(c=>c.id===category))return empty(page,"Invalid procurement sector");
  const now=new Date();
  let list=db.from("tenders").select("id,title,buyer,country_code,sector,deadline_at",{count:"exact"})
    .eq("status","published").eq("is_public",true).eq("source_verified",true)
    .gt("deadline_at",now.toISOString());
  if(query.closing)list=list.lte("deadline_at",new Date(now.getTime()+Number(query.closing)*86_400_000).toISOString());
  if(q)list=list.ilike("title","%"+escapeLike(q)+"%");
  if(country)list=list.eq("country_code",country);
  if(category)list=list.eq("sector",category);
  const response=await listShields.tenders.run(async signal=>{
    const result=await list.order("deadline_at",{ascending:true}).order("id").range(offset,offset+PAGE_SIZE-1).abortSignal(signal);
    if(result.error||!validRows(result.data))throw Error("Tender listings temporarily unavailable");
    return result;
   },signal).catch(()=>null);
  if(!response)return empty(page,"Tender listings temporarily unavailable");
  const {data,count}=response;
  const items=(data??[]).flatMap((row):MobileDiscoveryItem[]=>{
    if(typeof row.id!=="string"||!/^[a-f0-9-]{36}$/i.test(row.id))return [];
    const deadline=new Date(row.deadline_at);
    return [{id:row.id,title:small(row.title,110),
      subtitle:(small(row.country_code,2)+" · "+iconName(row.sector||"Tender")).trim(),
      detail:Number.isFinite(deadline.getTime())?"Deadline "+deadline.toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"}):"Review notice",
      href:"/app/tenders/"+row.id,image:null}];
  });
  return {items,total:count??items.length,page,size:PAGE_SIZE,error:null};
 }catch{return empty(page,"Source records could not be loaded");}
}
export type AppDetail={
 propertyEnquiry?:{id:number;mode:"registry"|"listing"};
 title:string;subtitle:string;summary:string;kind:"destination"|"hotel"|"property"|"tender";
 image:string|null;countryCode?:string|null;facts:Array<[string,string]>;source:string|null;
 website:string|null;fullSite:string;related:string;identityHref?:string;
};
function safeSite(v:unknown):string|null{
 if(typeof v!=="string"||v.length>2000)return null;
 try{const u=new URL(v);if(u.protocol!=="https:"||u.username||u.password||u.port||!u.hostname.includes(".")||/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname))return null;return u.toString()}
 catch{return null;}
}
export async function loadAppDetail(section:MobileSection,id:string,rawCountry?:unknown):Promise<AppDetail|null>{
 if(section==="destinations"){
  const country=parseDestinationCountry(rawCountry);
  if(country===null)return null;
  const lookup=await readMobileDestinationDetail(id,country);
  if(lookup.record||!lookup.fallback)return lookup.record;
  const dest=reviewedDestinationGuide(id,country);
  if(!dest)return null;
  const countryCode=destinationCountryCode(destinationGeography(dest.slug).country);
  return {title:dest.name,subtitle:"Destination guide",summary:dest.description,
   kind:"destination",image:localImage(dest.image_url),countryCode,facts:[["Destination",dest.name]],
   source:null,website:null,fullSite:storedDestinationHref(id,country),identityHref:"/app"+storedDestinationHref(id,country),related:"/app/hotels?"+new URLSearchParams({view:"booking",city:dest.name,...(countryCode?{country:countryCode}:{})})};
 }
 const db=publicDb();if(!db)return null;
 try{
  if(section==="hotels"){
   if(!/^osm:(node|way|relation)-[0-9]{1,19}$/.test(id))return null;
   const sourceId=id.slice(4).replace("-","/");
   const data=await detailShields.hotels.run(async bounded=>{
    const {data,error}=await db.from("hotel_catalog")
     .select("name,city,region,category,source_url,source_license,website,address,country_code,extract_country_hint")
     .eq("source","osm").eq("source_id",sourceId).abortSignal(bounded).maybeSingle();
    if(error||data!==null&&(!data||typeof data.name!=="string"))throw Error("Hotel source unavailable");
    return data;
   });
   if(!data||data.source_url!=="https://www.openstreetmap.org/"+sourceId||data.source_license!=="ODbL-1.0")return null;
   return {title:small(data.name,160),subtitle:iconName(data.category),
     summary:"OpenStreetMap directory record (© OpenStreetMap contributors, ODbL 1.0). Rates, availability, star rating and booking confirmation have not been verified.",
     kind:"hotel",image:null,
     facts:[["Location",small(data.city||data.region||"Not specified")],["Address",small(data.address||"Not available",180)],
       ["Property type",iconName(data.category)],["Country",data.country_code||"Unverified in source"]],
     source:safeSite(data.source_url),website:safeSite(data.website),
     fullSite:"/hotels/stay/"+id,related:"/app/hotels"};
  }
  if(section==="property"){
   if(!/^[a-z0-9][a-z0-9-]{1,127}$/.test(id))return null;
   const data=await readPublicProjectForPage(id);
   if(!data)return null;
   const registry=Boolean(data.registry_only||data.source_type==="registry"||data.data_quality_limited);
   return {title:small(data.title,160),subtitle:registry?"Public registry record":small(data.property_type)||"Property record",
     summary:small(data.description,850)||"Review the property record and confirm details with the source.",
     kind:"property",image:localImage(data.image),
     facts:[["City",small(data.city)||"Not specified"],["Location",small(data.location)||"Not specified"],
       ["Type",small(data.property_type)||"Not specified"],
       registry?["Current price","Request current details"]:["Listed price",small(data.formatted_price)||"Price on request"]],
     propertyEnquiry:Number.isSafeInteger(data.id)&&data.id>0?{id:data.id,mode:registry?"registry":"listing"}:undefined,
     source:safeSite(data.official_source_url),website:null,fullSite:"/real-estate/"+id,related:"/app/property"};
  }
  if(section==="tenders"){
   if(!/^[a-f0-9-]{36}$/i.test(id))return null;
   const data=await detailShields.tenders.run(async bounded=>{
    const {data,error}=await db.from("tenders")
     .select("title,buyer,country_code,sector,summary,deadline_at,source_url,source_name,requirements_verified")
     .eq("id",id).eq("status","published").eq("is_public",true).eq("source_verified",true)
     .gt("deadline_at",new Date().toISOString()).abortSignal(bounded).maybeSingle();
    if(error||data!==null&&(!data||typeof data.title!=="string"))throw Error("Tender source unavailable");
    return data;
   });
   if(!data)return null;
   return {title:small(data.title,180),subtitle:"Published procurement notice",
     summary:small(data.summary,900)||"Read the original issuing authority notice for full requirements.",
     kind:"tender",image:null,
     facts:[["Buyer",small(data.buyer,160)],["Country",small(data.country_code,2)],
       ["Sector",small(data.sector)],["Deadline",data.deadline_at?new Date(data.deadline_at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC":"Not specified"],
       ["Qualification","Verify on authority portal"]],
     source:safeTenderSource(data.source_url),website:null,fullSite:"/tender/"+id,related:"/app/tenders"};
  }
  return null;
 }catch{return null;}
}
