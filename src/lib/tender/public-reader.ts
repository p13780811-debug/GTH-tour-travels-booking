import "server-only";
import {unstable_cache} from "next/cache";
import {getPublicTender,getPublicTenderBatch,getTenderDiscoveryStats,parseTenderFilters,searchPublicTenders,type TenderFilters,type TenderResult} from "./catalog";
import {reserveTenderDetailRetry,reserveTenderRefresh} from "./read-budget";
import {createPublicReadShield} from "@/lib/supabase/public-read-shield";
const DETAIL_READ_DEADLINE_MS=5000;
const DETAIL_RETRY_MIN_REMAINING_MS=1000;
const DETAIL_PRIMARY_TRANSPORT_MS=3000;
const searchShield=createPublicReadShield({deadlineMs:5000}),detailShield=createPublicReadShield({deadlineMs:DETAIL_READ_DEADLINE_MS}),batchShield=createPublicReadShield({deadlineMs:5000}),statsShield=createPublicReadShield({deadlineMs:5000});
export const TENDER_READ_TTL=60;
const MAX_SNAPSHOT_AGE=5*60*1000;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
function normalized(filters:TenderFilters):TenderFilters|null{
 const p=new URLSearchParams();
 for(const key of ["q","country","sector","closingBefore","closingWithin","sort","page","scope","channel"] as const){const value=filters[key];if(value!==undefined&&value!=="")p.set(key,String(value));}
 if(!p.has("scope"))p.set("scope","world");
 const parsed=parseTenderFilters(p);if(!parsed.ok)return null;
 const query=parsed.filters.q.normalize("NFKC").replace(/\s+/g," ").toLocaleLowerCase("en");if(query.length>100)return null;
 return {...parsed.filters,q:query,
  nearby:parsed.filters.scope==="local"?[...new Set(filters.nearby??[])].filter(c=>/^[A-Z]{2}$/.test(c)&&c!==parsed.filters.country).sort().slice(0,12):[]};
}
// Coalesce a foreground refresh with Next's background revalidation. A first
// visitor after a quiet period waits for one fresh read, not an avoidable 503.
const filling=new Map<string,Promise<unknown>>();
function singleFill<T>(key:string,work:()=>Promise<T>):Promise<T>{
 if(process.env.GTH_CLOUDFLARE_INGRESS==="1")return work();
 const active=filling.get(key);if(active)return active as Promise<T>;
 const pending=Promise.resolve().then(work).finally(()=>filling.delete(key));filling.set(key,pending);return pending;
}
const freshSearch=(filters:TenderFilters)=>singleFill("search:"+JSON.stringify(filters),async()=>{
 await reserveTenderRefresh();return searchShield.run(async signal=>{const result=await searchPublicTenders(filters,signal);
 if(!result.ok)throw Error(result.error);return {result,readAt:Date.now()};});
});
class TenderGatewayReadError extends Error {
 constructor(){super("Tender catalogue gateway unavailable");}
}
class TenderRetryDeadlineError extends Error {
 constructor(){super("Tender detail retry deadline reached");}
}
class TenderTransportReadError extends Error {
 constructor(){super("Tender catalogue transport unavailable");}
}
type DetailFault="gateway"|"transport"|"transport_deadline";
const freshDetail=(id:string)=>singleFill("detail:"+id,async()=>{
 await reserveTenderRefresh();
 const started=Date.now();
 // Keep the existing five-second envelope and shared circuit. When a
 // shared retry limiter is configured, cancel the first wire read early
 // enough to allow ONE metered recovery. Never race abandoned I/O.
 const canRetry=Boolean(process.env.UPSTASH_REDIS_REST_URL&&process.env.UPSTASH_REDIS_REST_TOKEN);
 const fault:{kind:DetailFault|null}={kind:null};
 const attempt=(parent?:AbortSignal,primary=false)=>detailShield.run(async signal=>{
  const early=primary&&canRetry?AbortSignal.timeout(DETAIL_PRIMARY_TRANSPORT_MS):undefined;
  const wire=early?AbortSignal.any([signal,early]):signal;
  try{
   const result=await getPublicTender(id,wire);
   if(!result.ok){
    if(!signal.aborted&&!early?.aborted){
     if(result.retryableGateway===true)fault.kind="gateway";
     else if(canRetry&&result.retryableTransport===true)fault.kind="transport";
    }
    throw Error(result.error);
   }
   if(wire.aborted)throw Error("Tender detail transport deadline");
   return {result,readAt:Date.now()};
  }catch(error){
   if(early?.aborted&&!signal.aborted)fault.kind="transport_deadline";
   throw error;
  }
 },parent);
 try{return await attempt(undefined,true);}
 catch(error){
  const reason=fault.kind;
  if(!reason)throw error;
  const elapsed=Date.now()-started;
  const remaining=DETAIL_READ_DEADLINE_MS-elapsed;
  if(elapsed<0||remaining<DETAIL_RETRY_MIN_REMAINING_MS){
   if(reason==="gateway")throw new TenderGatewayReadError();
   throw new TenderTransportReadError();
  }
  // Reserve before each actual query. Retry uses only the shared limiter;
  // never fall back to another database or extend the overall deadline.
  const deadline=AbortSignal.timeout(remaining);
  try{await reserveTenderDetailRetry(deadline);}
  catch(retryBudgetError){if(deadline.aborted)throw new TenderRetryDeadlineError();throw retryBudgetError;}
  if(deadline.aborted)throw new TenderRetryDeadlineError();
  fault.kind=null;
  try{
   const answer=await attempt(deadline);
   console.info("Public tender detail recovered",reason==="gateway"?"postgrest_gateway_retry":"postgrest_transport_retry");
   return answer;
  }catch(retryError){
   if(deadline.aborted)throw new TenderRetryDeadlineError();
   if(fault.kind==="gateway")throw new TenderGatewayReadError();
   if(fault.kind==="transport"||fault.kind==="transport_deadline")throw new TenderTransportReadError();
   throw retryError;
  }
 }
});
const freshBatch=(ids:string[])=>singleFill("batch:"+ids.join(","),async()=>{
 await reserveTenderRefresh();return batchShield.run(async signal=>{const result=await getPublicTenderBatch(ids,signal);
 if(!result.ok)throw Error(result.error);return {result,readAt:Date.now()};});
});
const freshStats=(filters:TenderFilters)=>singleFill("stats:"+JSON.stringify(filters),async()=>{
 await reserveTenderRefresh();return statsShield.run(async signal=>{const result=await getTenderDiscoveryStats(filters,signal);
 if(!result)throw Error("Tender counts unavailable");return {result,readAt:Date.now()};});
});
const readSearch=unstable_cache(freshSearch,["gth-tender-search-v2"],{revalidate:TENDER_READ_TTL,tags:["gth-public-tenders"]});
const readDetail=unstable_cache(freshDetail,["gth-tender-detail-v2"],{revalidate:TENDER_READ_TTL,tags:["gth-public-tenders"]});
const readBatch=unstable_cache(freshBatch,["gth-tender-batch-v2"],{revalidate:TENDER_READ_TTL,tags:["gth-public-tenders"]});
const readStats=unstable_cache(freshStats,["gth-tender-facets-v2"],{revalidate:300,tags:["gth-public-tenders"]});
function usable(readAt:number,maxAge=MAX_SNAPSHOT_AGE){return Date.now()-readAt<=maxAge;}
function failure(error:unknown):Extract<TenderResult,{ok:false}>{
 const status=error&&typeof error==="object"&&"status" in error&&error.status===429?429:503;
 return {ok:false,status,error:status===429?"Catalogue refresh is busy. Your saved references are safe; retry shortly.":"Tender catalog temporarily unavailable"};
}
export async function searchCachedPublicTenders(filters:TenderFilters):Promise<TenderResult>{
 const key=normalized(filters);if(!key)return {ok:false,status:400,error:"Invalid tender filters"};
 if(key.scope==="local"&&!key.country)return {ok:true,items:[],total:0,page:key.page,size:12,countryRequired:true};
 try{
  let snapshot=await readSearch(key);
  if(!usable(snapshot.readAt)){
    try { snapshot=await freshSearch(key); }
    catch(error) {
      // On a short source outage keep the LAST confirmed public snapshot,
      // but never extend expired deadlines or mislabel it live.
      if(!usable(snapshot.readAt,15*60*1000))throw error;
    }
  }
  return {...snapshot.result,
    items:(Array.isArray(snapshot.result.items)?snapshot.result.items:[]).filter(row=>row&&Date.parse(row.deadline_at)>Date.now()),
    snapshotStale:!usable(snapshot.readAt),
    snapshotCheckedAt:new Date(snapshot.readAt).toISOString()};
 }catch(error){return failure(error);}
}
// OpenNext's incremental-cache implementation is not a reliable dependency
// for cold public detail reads on the current Worker (no persistent Next
// cache binding). Use the included regional Cache API only in production;
// cache failures are nonfatal, but the original shared quota is mandatory.
type DetailCache=Pick<Cache,"match"|"put">;
function workerDetailCache():DetailCache|undefined{
 if(process.env.VERCEL_ENV!=="production")return undefined;
 return (globalThis as typeof globalThis & {caches?:CacheStorage & {default?:DetailCache}}).caches?.default;
}
const DETAIL_CACHE_BYTES=128_000;
async function readWorkerDetail(id:string):Promise<Awaited<ReturnType<typeof getPublicTender>>>{
 const store=workerDetailCache();
 const key=new Request("https://www.gthproglobal.com/__gth_tender_detail_v1/"+id);
 try{
  const hit=await store?.match(key);
  if(hit?.status===200&&!hit.headers.has("set-cookie")){
   const until=Number(hit.headers.get("X-GTH-Tender-Detail-Until"));
   const bytes=Number(hit.headers.get("Content-Length"));
   if(until>Date.now()&&until<=Date.now()+TENDER_READ_TTL*1000&&bytes>0&&bytes<=DETAIL_CACHE_BYTES){
    const item=await hit.json() as NonNullable<Extract<Awaited<ReturnType<typeof getPublicTender>>,{ok:true}>["item"]>;
    if(item?.id===id&&Date.parse(item.deadline_at)>Date.now())return {ok:true,item};
   }
  }
 }catch{/* Regional cache unavailable: continue to the original budgeted read. */}
 // Never bypass or retry a denied quota; freshDetail preserves the existing
 // RLS, verified/public/active filters, signal and shared read budget.
 const snapshot=await freshDetail(id);
 const item=snapshot.result.item;
 if(!item||item.id!==id||!(Date.parse(item.deadline_at)>Date.now()))return {ok:true,item:null};
 const ttl=Math.min(TENDER_READ_TTL,Math.floor((Date.parse(item.deadline_at)-Date.now())/1000)-1);
 if(store&&ttl>0)try{
  const body=new TextEncoder().encode(JSON.stringify(item));
  if(body.byteLength<=DETAIL_CACHE_BYTES){
   await store.put(key,new Response(body,{headers:{
    "Content-Type":"application/json","Content-Length":String(body.byteLength),
    "Cache-Control":"public, max-age="+ttl,
    "X-GTH-Tender-Detail-Until":String(Date.now()+ttl*1000)
   }}));
  }
 }catch{/* A valid source response must survive cache write failure. */}
 return {ok:true,item};
}
export async function getCachedPublicTender(id:string):ReturnType<typeof getPublicTender>{
 if(!uuid.test(id))return {ok:false,status:400,error:"Invalid tender ID"};
 try{
  if(process.env.GTH_CLOUDFLARE_INGRESS==="1")return await readWorkerDetail(id.toLowerCase());
  let snapshot=await readDetail(id.toLowerCase());if(!usable(snapshot.readAt))snapshot=await freshDetail(id.toLowerCase());
  return {ok:true,item:snapshot.result.item&&Date.parse(snapshot.result.item.deadline_at)>Date.now()?snapshot.result.item:null};
 }catch(error){
  const result=failure(error);
  // Fixed categories only; no token, source payload or internal error message.
  const category=error&&typeof error==="object"&&"category" in error?error.category:null;
  const diagnostic=result.status===429?"quota":error instanceof TenderGatewayReadError?"postgrest_gateway"
   :error instanceof TenderTransportReadError?"postgrest_transport"
   :error instanceof TenderRetryDeadlineError||category==="deadline"?"deadline"
   :category==="circuit_open"?"circuit_open"
   :error&&typeof error==="object"&&"status" in error&&error.status===503?"quota_service_unavailable"
   :"upstream_or_cache";
  console.warn("Public tender detail unavailable",diagnostic);
  return result;
 }
}
export async function getCachedTenderBatch(ids:string[]):Promise<TenderResult>{
 if(!ids.length||ids.length>40||new Set(ids.map(id=>id.toLowerCase())).size!==ids.length||ids.some(id=>!uuid.test(id)))return {ok:false,status:400,error:"Choose up to 40 valid tender references"};
 try{
  const key=ids.map(id=>id.toLowerCase()).sort();let snapshot=await readBatch(key);if(!usable(snapshot.readAt))snapshot=await freshBatch(key);
  return {...snapshot.result,items:snapshot.result.items.filter(row=>Date.parse(row.deadline_at)>Date.now())};
 }catch(error){return failure(error);}
}
export async function getCachedTenderStats(filters:TenderFilters){
 const key=normalized({...filters,q:"",sector:"",page:1,closingBefore:undefined,closingWithin:undefined,sort:"deadline"});
 if(!key||(key.scope==="local"&&!key.country))return null;
 try{let snapshot=await readStats(key);if(!usable(snapshot.readAt,10*60*1000))snapshot=await freshStats(key);return {...snapshot.result,checkedAt:new Date(snapshot.readAt).toISOString()};}catch{return null;}
}
/** Never share geo/language-derived API responses through the CDN. */
export function tenderResponseHeaders(params:URLSearchParams,deadlines:string[]){
 if(params.getAll("country").length!==1||params.getAll("lang").length!==1||!/^[A-Z]{2}$/i.test(params.get("country")??"")||!/^(en|hi|bn|ta|te|mr|fr|es|pt|de|ar|uk|ru|zh|ja)$/.test(params.get("lang")??""))return {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
 const ttl=Math.max(0,Math.min(60,...deadlines.map(date=>Math.floor((Date.parse(date)-Date.now())/1000)-1).filter(Number.isFinite)));
 return {"Cache-Control":`public, max-age=0, s-maxage=${ttl}, must-revalidate`,"X-Content-Type-Options":"nosniff"};
}
