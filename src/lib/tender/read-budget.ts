import "server-only";
import {createClient} from "@supabase/supabase-js";
import {enforceRateLimit} from "@/lib/security/rate-limit";
import {RequestError} from "@/lib/security/request";

let minute=-1,day=-1,minuteCount=0,dayCount=0;
let redisRetryAt=0;
/** Only cache fills consume the refresh budget, never ordinary warm views.
 * Existing Upstash gives one shared, environment-separated global bucket.
 * An unavailable configured limiter falls back to one database-backed bucket.
 * The original per-worker budget remains available for local unconfigured builds.
 */
export async function reserveTenderRefresh():Promise<void>{
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(url||token){
  if(Date.now()>=redisRetryAt){
   try{
    // Match the native Worker quota deadline; a stalled Redis request
    // cannot unnecessarily consume the whole fallback/read window.
    if(process.env.GTH_CLOUDFLARE_INGRESS==="1"){
     await enforceRateLimit(new Request("https://www.gthproglobal.com/api/tender"),"tender_reads","shared-public-catalogue",process.env,AbortSignal.timeout(1500));
    }else await enforceRateLimit(new Request("https://www.gthproglobal.com/api/tender"),"tender_reads","shared-public-catalogue");
    return;
   }catch(error){
    if(!(error instanceof RequestError)||error.status!==503)throw error;
    redisRetryAt=Date.now()+60000;
    console.warn("Tender read budget using database fallback");
   }
  }
  await reserveDatabaseBudget();
  return;
 }
 const now=Date.now(),currentMinute=Math.floor(now/60000),currentDay=Math.floor(now/86400000);
 if(minute!==currentMinute){minute=currentMinute;minuteCount=0;}
 if(day!==currentDay){day=currentDay;dayCount=0;}
 if(minuteCount>=30||dayCount>=1000)throw new RequestError("Catalogue refresh is busy. Please try again shortly.",429,{"Retry-After":"60"});
 minuteCount++;dayCount++;
}
/** Retry-only reservation: shared Redis or fail closed. Existing primary
 * reads still have their configured DB fallback; a retry cannot invoke it
 * or change its cooldown state (which might cause a later DB reservation).
 */
export async function reserveTenderDetailRetry(signal:AbortSignal):Promise<void>{
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(signal.aborted||!url||!token||Date.now()<redisRetryAt)
  throw new RequestError("Retry protection unavailable",503);
 await enforceRateLimit(new Request("https://www.gthproglobal.com/api/tender"),"tender_reads","shared-public-catalogue",process.env,
  AbortSignal.any([signal,AbortSignal.timeout(3000)]));
}
export function tenderReadProtection(){return process.env.UPSTASH_REDIS_REST_URL&&process.env.UPSTASH_REDIS_REST_TOKEN?"shared":"per-worker";}

async function reserveDatabaseBudget(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new RequestError("Request protection unavailable",503);
 const environment=process.env.VERCEL_ENV??(process.env.NODE_ENV==="production"?"production":"development");
 let allowed:boolean;
 if(process.env.GTH_CLOUDFLARE_INGRESS==="1"){
  // Same existing durable quota RPC and service credential, never used
  // for catalogue data. Fixed endpoint, no SDK or Next fetch cache.
  try{
   const base=new URL(url);
   if(base.protocol!=="https:"||!/^([a-z0-9-]+)\.supabase\.co$/.test(base.hostname)||base.username||base.password||base.port||base.pathname!=="/"||base.search||base.hash||!["preview","production"].includes(environment)||key.length>4096)throw Error();
   const headers:Record<string,string>={apikey:key,Accept:"application/json","Content-Type":"application/json"};
   if(!key.startsWith("sb_secret_")){
    const parts=key.split(".");
    if(parts.length!==3)throw Error();
    const claims=JSON.parse(atob(parts[1].replace(/-/g,"+").replace(/_/g,"/")));
    if(claims.role!=="service_role"||claims.ref&&claims.ref!==base.hostname.split(".")[0])throw Error();
    headers.Authorization="Bearer "+key;
   }
   const response=await fetch(new URL("/rest/v1/rpc/tender_reserve_fallback_read",base),{method:"POST",headers,body:JSON.stringify({p_environment:environment}),cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(2500)});
   if(!response.ok||Number(response.headers.get("content-length"))>64){await response.body?.cancel().catch(()=>{});throw Error();}
   const result:unknown=await response.json();
   if(typeof result!=="boolean")throw Error();
   allowed=result;
  }catch{
   console.warn("Tender read budget unavailable","worker_quota_rpc");
   throw new RequestError("Request protection unavailable",503);
  }
 }else{
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.rpc("tender_reserve_fallback_read",{p_environment:environment}).abortSignal(AbortSignal.timeout(2500));
  if(error||typeof data!=="boolean")throw new RequestError("Request protection unavailable",503);
  allowed=data;
 }
 if(!allowed)throw new RequestError("Catalogue refresh is busy. Please try again shortly.",429,{"Retry-After":"60"});
}
