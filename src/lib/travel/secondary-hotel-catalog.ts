import "server-only";
import {unstable_cache} from "next/cache";
import {configuredTravelPublicDb} from "../supabase/travel-public-config";
import type {HotelProfile} from "./nuitee-free-hotels";
type Page={items:HotelProfile[];hasMore:boolean;stale?:boolean};
type Scope=(country:string,city:string,page:number)=>{country:string;city:string;key:string};
type Parse=(input:unknown,country:string,city:string)=>Page;
type Batch=Record<string,{checkedAt:number;page:Page}>;
const DAY=86400000,WEEK=7*DAY;
let memory:Batch|undefined,renewAt=0,retryAt=0,pending:Promise<Batch>|undefined;
async function readFresh(scope:Scope,parse:Parse):Promise<Batch>{
 if(process.env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED!=="true")throw Error("Secondary catalog disabled");
 const cfg=configuredTravelPublicDb();
 if(!cfg.url||!cfg.key||cfg.url===process.env.NEXT_PUBLIC_SUPABASE_URL)throw Error("Secondary catalog unavailable");
 const url=new URL("/rest/v1/gth_hotel_content_snapshots",cfg.url);
 url.search="select=country_code,city_key,city,profiles,checked_at&order=country_code.asc,city_key.asc&limit=151";
 const headers:Record<string,string>={apikey:cfg.key,Accept:"application/json"};
 if(!cfg.key.startsWith("sb_publishable_"))headers.Authorization="Bearer "+cfg.key;
 const response=await fetch(url,{headers,redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!response.ok||Number(response.headers.get("content-length")||0)>2000000)throw Error("Catalog unavailable");
 const body=await response.text();if(body.length>2000000)throw Error("Catalog too large");
 const rows=JSON.parse(body);if(!Array.isArray(rows)||!rows.length||rows.length>150)throw Error("Invalid catalog");
 const result:Batch={};
 for(const row of rows){
  try{
  const s=scope(row.country_code,row.city,1),checkedAt=Date.parse(row.checked_at);
  if(!s.city||row.city_key!==s.city.toLocaleLowerCase("en")||!Number.isFinite(checkedAt)||checkedAt>Date.now()||!Array.isArray(row.profiles)||row.profiles.length>24)throw Error("Invalid catalog row");
  const {items}=parse({data:row.profiles.map((p:Record<string,unknown>)=>({...p,main_photo:p.image}))},s.country,s.city);
  const seen=new Set<string>();
  const valid=items.filter(p=>{if(!/^lp[0-9a-f]{5,32}$/.test(p.id)||!p.image||/placeholder|no[-_]?image|default[-_]?hotel/i.test(p.image))return false;const u=new URL(p.image),key=u.origin+u.pathname;if(seen.has(key))return false;seen.add(key);return true;});
  if(result[s.key]||!valid.length)throw Error("Invalid catalog identities");
  result[s.key]={checkedAt,page:{items:valid,hasMore:false}};
  }catch{/* Skip only the invalid city row; never substitute another city. */}
 }
 if(!Object.keys(result).length)throw Error("No valid secondary hotel catalog rows");
 return result;
}
// Only the reviewed server reader supplies the pure scope and parser callbacks.
export async function getSecondaryHotelSnapshot(country:string,city:string,scope:Scope,parse:Parse):Promise<Page|null>{
 if(process.env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED!=="true")return null;
 const s=scope(country,city,1);if(!s.city)return null;
 const now=Date.now();
 if(now>=renewAt&&now>=retryAt){
  if(process.env.GTH_CLOUDFLARE_INGRESS==="1"){
   // Worker cache APIs may be unavailable on Access-protected preview. Keep
   // only fulfilled public data across requests, never a request-owned promise.
   try{const batch=await readFresh(scope,parse);memory=batch;renewAt=Date.now()+WEEK;retryAt=0;}
   catch{retryAt=Date.now()+(memory?DAY:120000);if(!memory)throw Error("Secondary hotel catalogue unavailable");}
  }else{
   if(!pending){pending=unstable_cache(()=>readFresh(scope,parse),["gth-secondary-hotel-catalog-v1"],{revalidate:604800})().then(batch=>{memory=batch;renewAt=Date.now()+WEEK;return batch;}).catch(error=>{retryAt=Date.now()+(memory?DAY:120000);throw error;}).finally(()=>{pending=undefined;});}
   try{await pending;}catch{/* Keep the last successfully read static catalog. */}
  }
 }
 const entry=memory?.[s.key];return entry?{...entry.page,stale:Date.now()-entry.checkedAt>=DAY}:null;
}
