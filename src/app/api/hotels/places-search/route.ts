import {HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";
import {enforceRateLimit} from "@/lib/security/rate-limit";
import {RequestError,requestError} from "@/lib/security/request";

export const dynamic="force-dynamic";
const PATH="/v1/places/search";
const CACHE_CONTROL="public, s-maxage=3600, stale-while-revalidate=86400";
const MAX_BYTES=128000;
// One bounded upstream call. External retrieval has exceeded the previous 5s budget.
const UPSTREAM_TIMEOUT_MS=12000;
type CacheStore=Pick<Cache,"match"|"put">;
function edgeCache():CacheStore|undefined{
 if(process.env.GTH_CLOUDFLARE_INGRESS!=="1")return undefined;
 return (globalThis as typeof globalThis & {caches?:CacheStorage&{default?:CacheStore}}).caches?.default;
}
async function boundedJson(response:Response):Promise<unknown>{
 const reader=response.body?.getReader();
 if(!reader)throw new RequestError("Hotel place search unavailable",502);
 const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,body="",finished=false;
 try{
  for(;;){const {done,value}=await reader.read();if(done){finished=true;break;}size+=value.byteLength;if(size>MAX_BYTES)throw new RequestError("Hotel place search unavailable",502);body+=decoder.decode(value,{stream:true});}
  return JSON.parse(body+decoder.decode());
 }finally{if(!finished)void reader.cancel().catch(()=>{});reader.releaseLock();}
}
// Preserve the supplier envelope and metadata. An application error must never
// be cached as a successful suggestion response.
function validPlacesEnvelope(value:unknown):boolean{
 if(!value||typeof value!=="object"||Array.isArray(value))return false;
 const body=value as Record<string,unknown>;
 if(!Array.isArray(body.predictions)||body.predictions.length>50)return false;
 if(body.status==="ZERO_RESULTS")return body.predictions.length===0;
 if(body.status!=="OK")return false;
 return body.predictions.every(item=>{
  if(!item||typeof item!=="object"||Array.isArray(item))return false;
  const p=item as Record<string,unknown>;
  return typeof p.place_id==="string"&&/^[A-Za-z0-9_-]{1,256}$/.test(p.place_id)&&
   typeof p.description==="string"&&p.description.trim().length>0&&p.description.length<=1000;
 });
}
export async function GET(request:Request):Promise<Response>{
 let phase:"validation"|"rate-limit"|"upstream-fetch"|"upstream-status"|"upstream-content-type"|"upstream-size"|"upstream-cookie"|"upstream-json"|"upstream-envelope"="validation";
 let upstreamSignal:AbortSignal|undefined;
 let upstreamStatus:number|undefined;
 try{
  const url=new URL(request.url),params=url.searchParams;
  if(url.search.length>600||params.getAll("query").length!==1||params.getAll("language").length>1||
     [...params.keys()].some(key=>key!=="query"&&key!=="language"))throw new RequestError("Invalid place search",400);
  const query=(params.get("query")??"").normalize("NFKC").trim().replace(/ +/g," ");
  const language=params.get("language")??"en";
  if(query.length<2||query.length>100||!/^[\p{L}\p{M}\p{N} .,'’&()\-]+$/u.test(query)||language!=="en")throw new RequestError("Invalid place search",400);
  const key=new URL("/__gth_public_places_v2",url.origin);
  key.searchParams.set("query",query);key.searchParams.set("language",language);
  const cache=edgeCache();
  let cached:Response|undefined;
  try{cached=await cache?.match(new Request(key));}catch{/* Cache outage does not break search. */}
  if(cached?.status===200&&!cached.headers.has("set-cookie"))return cached;
  phase="rate-limit";
  await enforceRateLimit(request,"hotel_content");
  const upstream=new URL(PATH,HOTEL_BOOKING_ORIGIN);
  upstream.searchParams.set("query",query);upstream.searchParams.set("language",language);
  phase="upstream-fetch";
  upstreamSignal=AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  const response=await fetch(upstream,{method:"GET",headers:{Accept:"application/json",Origin:HOTEL_BOOKING_ORIGIN},credentials:"omit",redirect:"error",cache:"no-store",signal:upstreamSignal});
  upstreamStatus=response.status;
  phase="upstream-status";
  if(!response.ok)throw new RequestError("Hotel place search unavailable",502);
  phase="upstream-content-type";
  if(!/^application\/(?:json|[\w.+-]+\+json)(?:\s*;|$)/i.test(response.headers.get("content-type")??""))throw new RequestError("Hotel place search unavailable",502);
  phase="upstream-size";
  if(Number(response.headers.get("content-length"))>MAX_BYTES)throw new RequestError("Hotel place search unavailable",502);
  phase="upstream-cookie";
  if(response.headers.has("set-cookie"))throw new RequestError("Hotel place search unavailable",502);
  phase="upstream-json";
  const body=await boundedJson(response);
  phase="upstream-envelope";
  if(!validPlacesEnvelope(body))throw new RequestError("Hotel place search unavailable",502);
  const result=Response.json(body,{headers:{"Cache-Control":CACHE_CONTROL,"X-Content-Type-Options":"nosniff"}});
  try{await cache?.put(new Request(key),result.clone());}catch{/* Cache is optional. */}
  return result;
 }catch(error){
  if(phase.startsWith("upstream-")){
   // Fixed reason/status only. Never log query, URL, credentials, response body or headers.
   const timeout=upstreamSignal?.aborted===true;
   console.warn("hotel_places_upstream_failure",{phase:timeout?"upstream-timeout":phase,status:upstreamStatus??null});
   if(timeout)return requestError(new RequestError("Hotel place search unavailable",504));
  }
  return requestError(error);
 }
}
