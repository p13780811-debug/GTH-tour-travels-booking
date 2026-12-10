import "server-only";
import {unstable_cache} from "next/cache";
import {configuredTravelPublicDb} from "../supabase/travel-public-config";
import {hotelContentScope,parseNuiteeHotels,type HotelContentPage} from "./nuitee-hotel-content-core";
type Entry={checkedAt:number;page:HotelContentPage};
type Batch=Record<string,Entry>;
const DAY=86400000,WEEK=7*DAY;
let memory:Batch|undefined,renewAt=0,retryAt=0,pending:Promise<Batch>|undefined;
async function readFresh():Promise<Batch>{
 if(process.env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED!=="true")throw Error("Secondary catalog disabled");
 const cfg=configuredTravelPublicDb();
 if(!cfg.url||!cfg.key||cfg.url===process.env.NEXT_PUBLIC_SUPABASE_URL)throw Error("Secondary catalog unavailable");
 const url=new URL("/rest/v1/gth_hotel_content_snapshots",cfg.url);
 url.search=new URLSearchParams({select:"country_code,city_key,city,profiles,checked_at",order:"country_code.asc,city_key.asc",limit:"151"}).toString();
 const headers:Record<string,string>={apikey:cfg.key,Accept:"application/json"};
 if(!cfg.key.startsWith("sb_publishable_"))headers.Authorization="Bearer "+cfg.key;
 const response=await fetch(url,{headers,redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!response.ok||Number(response.headers.get("content-length")||0)>2000000)throw Error("Catalog unavailable");
 const body=await response.text();if(body.length>2000000)throw Error("Catalog too large");
 const rows=JSON.parse(body);if(!Array.isArray(rows)||!rows.length||rows.length>150)throw Error("Invalid catalog");
 const result:Batch={};
 for(const row of rows){
  const scope=hotelContentScope(row.country_code,row.city,1),checkedAt=Date.parse(row.checked_at);
  if(!scope.city||row.city_key!==scope.city.toLocaleLowerCase("en")||!Number.isFinite(checkedAt)||checkedAt>Date.now()||!Array.isArray(row.profiles)||row.profiles.length>24)throw Error("Invalid catalog row");
  const {items}=parseNuiteeHotels({data:row.profiles.map((p:Record<string,unknown>)=>({...p,main_photo:p.image}))},scope.country,scope.city);
  const seen=new Set<string>();
  const valid=items.filter(p=>{if(!/^lp[0-9a-f]{5,32}$/.test(p.id)||!p.image||/placeholder|no[-_]?image|default[-_]?hotel/i.test(p.image))return false;const u=new URL(p.image),key=u.origin+u.pathname;if(seen.has(key))return false;seen.add(key);return true;});
  if(result[scope.key]||!valid.length)throw Error("Invalid catalog identities");
  result[scope.key]={checkedAt,page:{items:valid,hasMore:false}};
 }
 return result;
}
// A single city-independent cache key. Request dates/guests never reach the DB.
const readCached=unstable_cache(readFresh,["gth-secondary-hotel-catalog-v1"],{revalidate:604800});
export async function getSecondaryHotelSnapshot(country:string,city:string):Promise<HotelContentPage|null>{
 if(process.env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED!=="true")return null;
 const scope=hotelContentScope(country,city,1);if(!scope.city)return null;
 const now=Date.now();
 if(now>=renewAt&&now>=retryAt){
  if(!pending){pending=readCached().then(batch=>{memory=batch;renewAt=Date.now()+WEEK;return batch;}).catch(error=>{retryAt=Date.now()+DAY;throw error;}).finally(()=>{pending=undefined;});}
  try{await pending;}catch{/* Keep the last successfully read static catalog. */}
 }
 const entry=memory?.[scope.key];return entry?{...entry.page,stale:Date.now()-entry.checkedAt>=DAY}:null;
}
