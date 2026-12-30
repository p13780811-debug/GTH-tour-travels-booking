// Cloudflare's included regional Cache API. No Redis commands, storage product,
// or paid binding. Only fixed anonymous public read endpoints are eligible.
type CachePolicy={ttl:number;clientControl:string;retention?:number};
const policies:Record<string,CachePolicy>={
 "/api/deals":{ttl:43200,clientControl:"no-store"},
 "/api/mobility/cities":{ttl:300,clientControl:"public, s-maxage=300, stale-while-revalidate=60"},
 "/api/mobility/traffic":{ttl:15,clientControl:"public, max-age=0, s-maxage=25"},
 "/api/real-estate/registry-preview":{ttl:60,clientControl:"no-store",retention:86400},
 "/api/stadiums/concierge":{ttl:300,clientControl:"public, s-maxage=3600"},
};
type CacheStore=Pick<Cache,"match"|"put"|"delete">;
function regionalCache(trustedIngress=process.env.GTH_CLOUDFLARE_INGRESS==="1"):CacheStore|undefined{
 if(!trustedIngress)return undefined;
 return (globalThis as typeof globalThis & {caches?:CacheStorage & {default?:CacheStore}}).caches?.default;
}
export function publicReadCacheKey(req:Request):{key:Request;policy:CachePolicy}|null{
 if(req.method!=="GET"||req.headers.has("authorization")||req.headers.has("cookie")||
 ["range","rsc","x-middleware-prefetch","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch","next-action","cf-access-jwt-assertion"].some(name=>req.headers.has(name)))return null;
 const url=new URL(req.url);
 const policy=Object.prototype.hasOwnProperty.call(policies,url.pathname)?policies[url.pathname]:undefined;
 if(!policy||url.search.length>600)return null;
 if(url.pathname==="/api/deals"){
  if(url.search)return null;
  return {key:new Request(url.origin+"/__gth_public_read_v1/api/deals"),policy};
 }
 const field=url.pathname.endsWith("/traffic")?"city":url.pathname.endsWith("/concierge")?"venue":"q";
 if([...url.searchParams.keys()].some(k=>k!==field)||url.searchParams.getAll(field).length!==1)return null;
 const raw=url.searchParams.get(field)||"";
 let value=raw;
 if(field==="q"){
  value=raw.normalize("NFKC").trim().replace(/\s+/gu," ");
  if(value.length<2||value.length>70||!/^[\p{L}\p{M}\p{N} .&'’-]+$/u.test(value))return null;
  // City search normalizes to lowercase before querying. Preserve registry
  // case to avoid assumptions about the database collation.
  if(url.pathname==="/api/mobility/cities")value=value.toLocaleLowerCase("en");
 }else if(field==="city"){
  if(!/^(?:mumbai|kolkata|d:[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(value)||value.length>142)return null;
 }else if(!/^[a-z0-9-]{3,70}$/.test(value))return null;
 const key=new URL(url.origin);
 // A versioned, separate namespace prevents mixing with framework/CDN caches.
 key.pathname=(url.pathname==="/api/real-estate/registry-preview"?"/__gth_registry_research_v2":policy.retention?"/__gth_public_read_snapshot_v1":"/__gth_public_read_v1")+url.pathname;
 key.searchParams.set(field,value);
 return {key:new Request(key.toString()),policy};
}
export async function readPublicEdgeCache(req:Request,trustedIngress?:boolean,allowStale=false):Promise<Response|null>{
 try{
  const cache=regionalCache(trustedIngress),entry=publicReadCacheKey(req);
  if(!cache||!entry)return null;
  const stored=await cache.match(entry.key);
  if(!stored||stored.status!==200||stored.headers.has("set-cookie"))return null;
  let fresh=true;
  if(entry.policy.retention){
   const now=Date.now(),freshUntil=Number(stored.headers.get("X-GTH-Fresh-Until")),validUntil=Number(stored.headers.get("X-GTH-Valid-Until"));
   if(validUntil<=now||freshUntil<=0)return null;
   fresh=freshUntil>now;
   if(!fresh&&!allowStale)return null;
  }
  const headers=new Headers(stored.headers);
  headers.set("Cache-Control",entry.policy.clientControl);
  headers.set("X-Content-Type-Options","nosniff");
  headers.set("X-GTH-Read-Cache",fresh?"HIT":"STALE");
  headers.delete("X-GTH-Fresh-Until");
  headers.delete("X-GTH-Valid-Until");
  return new Response(stored.body,{status:200,headers});
 }catch{return null;}
}
/** Call only with a successful, anonymous, source-backed response after validation.
 * Payload expiry (if any) is a hard cap, never extended by a cache hit. */
const CACHE_BODY_BYTES=128_000;
const CACHE_BODY_TIMEOUT_MS=2500;
// Bound bytes before allocating a contiguous buffer. A cloned response is a
// tee: awaiting cancellation can wait for the caller's original stream.
async function boundedCacheBody(response:Response):Promise<Uint8Array<ArrayBuffer>|null>{
 const length=response.headers.get("content-length");
 if(length!==null&&Number(length)>CACHE_BODY_BYTES)return null;
 if(!response.body)return null;
 const reader=response.clone().body!.getReader();
 let timedOut=false,bytes=0,finished=false;
 const chunks:Uint8Array[]=[];
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 const timer=setTimeout(()=>{timedOut=true;cancel();},CACHE_BODY_TIMEOUT_MS);
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(timedOut)return null;
   if(done){finished=true;break;}
   bytes+=value.byteLength;
   if(bytes>CACHE_BODY_BYTES)return null;
   chunks.push(value);
  }
  const body=new Uint8Array(bytes);
  let offset=0;
  for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength;}
  return body;
 }catch{return null;}
 finally{clearTimeout(timer);if(!finished&&!timedOut)cancel();reader.releaseLock();}
}
export async function storePublicEdgeCache(req:Request,response:Response,expiresAt=Infinity,trustedIngress?:boolean):Promise<Response>{
 try{
  const cache=regionalCache(trustedIngress),entry=publicReadCacheKey(req);
  if(!cache||!entry||response.status!==200||response.headers.has("set-cookie"))return response;
  const now=Date.now();
  const ttl=Math.min(entry.policy.retention??entry.policy.ttl,Math.floor((expiresAt-now)/1000)-1);
  if(!Number.isFinite(ttl)||ttl<1)return response;
  const headers=new Headers({"Content-Type":"application/json","Cache-Control":"public, max-age="+ttl,"X-Content-Type-Options":"nosniff"});
  if(entry.policy.retention){
   headers.set("X-GTH-Fresh-Until",String(now+Math.min(ttl,entry.policy.ttl)*1000));
   headers.set("X-GTH-Valid-Until",String(now+ttl*1000));
  }
  // Limit cached JSON and avoid accidentally persisting a large response.
  const body=await boundedCacheBody(response);
  if(!body)return response;
  await cache.put(entry.key,new Response(body,{status:200,headers}));
 }catch{/* Cache availability must not change application behavior. */}
 return response;
}
export async function invalidateTrafficEdgeCache(request:Request,city:string):Promise<void>{
 try{
  const url=new URL("/api/mobility/traffic",request.url);url.searchParams.set("city",city);
  const entry=publicReadCacheKey(new Request(url));
  if(entry)await regionalCache()?.delete(entry.key);
 }catch{/* Other regions expire within 15 seconds. */}
}
