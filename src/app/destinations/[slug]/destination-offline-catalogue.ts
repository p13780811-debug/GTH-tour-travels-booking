import {resolveDestinationRow,validatedCountry} from "../../../lib/destinations/country";
import {projectDestinationSnapshotRow,TransientDestinationRead,type DestinationLookup,type DestinationRow} from "./destination-detail-snapshot";
import publishedManifest from "../../../lib/destinations/offline-catalogue-manifest.json";

// Only a complete, reviewed and release-pinned public extract may be used.
// The bootstrap manifest deliberately contains no data.
export const OFFLINE_MIN_ROWS=38000;
export const OFFLINE_MAX_ROWS=100000;
export const OFFLINE_MAX_AGE=48*3600_000;
export const OFFLINE_MAX_SHARD_BYTES=2_097_152;
export const OFFLINE_MAX_TOTAL_BYTES=100*1024*1024;
export const OFFLINE_ASSET_PREFIX="/__gth_catalogue/v1/";
type Shard={sha256:string;bytes:number;count:number};
type Manifest={version:1;generatedAt:number;count:number;shards:Record<string,Shard>};
const digestPattern=/^[a-f0-9]{64}$/;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export async function sha256Hex(bytes:Uint8Array<ArrayBuffer>){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function catalogueBucket(slug:string){
 return (await sha256Hex(new TextEncoder().encode(slug))).slice(0,2);
}
export function validOfflineManifest(value:unknown,now:number,minRows=OFFLINE_MIN_ROWS):value is Manifest{
 if(!value||typeof value!=="object")return false;
 const m=value as Manifest;
 if(m.version!==1||!Number.isSafeInteger(m.generatedAt)||m.generatedAt<=0||now<m.generatedAt||now-m.generatedAt>=OFFLINE_MAX_AGE||
  !Number.isSafeInteger(m.count)||m.count<minRows||m.count>OFFLINE_MAX_ROWS||!m.shards||typeof m.shards!=="object"||Array.isArray(m.shards))return false;
 let count=0,bytes=0;const digests=new Set<string>();
 for(const [key,v] of Object.entries(m.shards)){
  if(!/^[a-f0-9]{2}$/.test(key)||!v||!digestPattern.test(v.sha256)||digests.has(v.sha256)||
   !Number.isSafeInteger(v.count)||v.count<1||v.count>4096||!Number.isSafeInteger(v.bytes)||v.bytes<2||v.bytes>OFFLINE_MAX_SHARD_BYTES)return false;
  digests.add(v.sha256);count+=v.count;bytes+=v.bytes;
 }
 return count===m.count&&bytes<=OFFLINE_MAX_TOTAL_BYTES;
}
async function readShard(ref:Shard,fetchAsset:typeof fetch,signal:AbortSignal):Promise<unknown[]>{
 const url="https://www.gthproglobal.com"+OFFLINE_ASSET_PREFIX+ref.sha256+".json";
 const res=await fetchAsset(url,{method:"GET",cache:"no-store",redirect:"error",signal,headers:{accept:"application/json"}});
 if(!res.ok||!res.body||res.headers.has("set-cookie")||!/^application\/json(?:;|$)/i.test(res.headers.get("content-type")||""))throw Error("Offline asset unavailable");
 const advertised=res.headers.get("content-length");
 // CDN may compress the transfer; validate actual decoded bytes and digest.
 if(advertised!==null&&(!/^\d+$/.test(advertised)||Number(advertised)>OFFLINE_MAX_SHARD_BYTES))throw Error("Offline asset size invalid");
 const reader=res.body.getReader(),data=new Uint8Array(ref.bytes);let size=0,complete=false;
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener("abort",cancel,{once:true});
 try{
  for(;;){const {done,value}=await reader.read();if(signal.aborted)throw Error("Offline deadline");if(done){complete=true;break;}
   if(size+value.byteLength>data.length)throw Error("Offline asset overflow");data.set(value,size);size+=value.byteLength;}
 }finally{signal.removeEventListener("abort",cancel);if(!complete)cancel();reader.releaseLock();}
 if(size!==ref.bytes||await sha256Hex(data)!==ref.sha256)throw Error("Offline integrity failure");
 const rows:unknown=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data));
 if(!Array.isArray(rows)||rows.length!==ref.count)throw Error("Offline row count invalid");
 return rows;
}
/** Snapshot is positive-only. An old extract cannot establish that a city
 * is missing now. Exact country and suffix rules are the same as the live DB. */
export async function readOfflineDestination(slug:string,country:string,manifest:unknown=publishedManifest,fetchAsset:typeof fetch=fetch,now=Date.now(),minRows=OFFLINE_MIN_ROWS):Promise<DestinationLookup|null>{
 if(slug.length>140||!slugPattern.test(slug)||country!==""&&validatedCountry(country)!==country||!validOfflineManifest(manifest,now,minRows))return null;
 const signal=AbortSignal.timeout(1800);
 const buckets=new Map<string,Promise<unknown[]>>();
 try{
  const result=await resolveDestinationRow<DestinationRow>(slug,country,async(candidate,scope,code)=>{
   const bucket=await catalogueBucket(candidate),ref=manifest.shards[bucket];
   if(!ref)return [];
   if(!buckets.has(bucket))buckets.set(bucket,readShard(ref,fetchAsset,signal));
   const raw=await buckets.get(bucket)!;
   const matches:DestinationRow[]=[];
   for(const value of raw){
    if(!value||typeof value!=="object")throw Error("Invalid offline row");
    const item=value as Record<string,unknown>;
    if(item.slug!==candidate)continue;
    const row=projectDestinationSnapshotRow(item,candidate,"");
    if(!row)throw Error("Invalid offline identity");
    if((!scope||row.country===scope)&&(!code||row.country_code===code))matches.push(row);
   }
   return matches;
  });
  if(signal.aborted||result.status!=="found")return null;
  return {...result,snapshotAt:manifest.generatedAt};
 }catch{return null;}
}
/** Never bypass authorization, quota, missing/ambiguous live results, or
 * configuration failure. Static assets are from the fixed public origin,
 * with content-addressed paths and a digest pinned in the tested source. */
export async function recoverOfflineDestination(read:()=>Promise<DestinationLookup>,offline:()=>Promise<DestinationLookup|null>):Promise<DestinationLookup>{
 try{return await read();}
 catch(error){
  if(!(error instanceof TransientDestinationRead))throw error;
  const fallback=await offline();
  if(fallback?.status==="found")return fallback;
  throw error;
 }
}
