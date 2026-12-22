// Only used for fixed, anonymous OSM catalogue reads. Cache the completed JSON
// value, not a cross-request Worker I/O promise; no new Cloudflare bindings.
type RegionalCache=Pick<Cache,"match"|"put">;
type Kind="cities"|"places"|"progress";
type Options={cache?:RegionalCache;now?:()=>number};
const MAX_BYTES=128_000;
const ORIGIN="https://www.gthproglobal.com";

// Keep the source identity in the key; preview and local builds must not use
// production regional data. All caller-specific filters are passed explicitly.
export function productionCatalogueCache():RegionalCache|undefined{
 if(process.env.GTH_CLOUDFLARE_INGRESS!=="1"||process.env.VERCEL_ENV!=="production"||
  process.env.GTH_PUBLIC_LAUNCH_ENABLED!=="true")return undefined;
 return (globalThis as typeof globalThis & {caches?:CacheStorage & {default?:RegionalCache}}).caches?.default;
}
export async function cachedPublicCatalogue<T>(
 kind:Kind,source:string|undefined,filters:readonly unknown[],ttlSeconds:number,
 read:()=>Promise<T>,valid:(data:unknown)=>data is T,options:Options={cache:productionCatalogueCache()},
):Promise<T>{
 const cache=options.cache;
 if(!cache||!source)return read();
 let key:Request;
 try{
  // No credential, user token or raw query string is stored in the cache key.
  const identity=JSON.stringify([new URL(source).origin,kind,filters]);
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(identity));
  const digest=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
  key=new Request(ORIGIN+"/__gth_osm_catalogue_v1/"+kind+"/"+digest);
 }catch{return read();}
 const now=options.now??Date.now;
 try{
  const hit=await cache.match(key);
  if(hit?.status===200&&!hit.headers.has("set-cookie")){
   const expires=Number(hit.headers.get("x-gth-catalogue-until"));
   if(expires>now()){
    const raw=await hit.text();
    if(new TextEncoder().encode(raw).byteLength<=MAX_BYTES){
     const data:unknown=JSON.parse(raw);
     if(valid(data))return data;
    }
   }
  }
 }catch{/* regional cache miss/unavailable; retain existing read semantics */}
 const data=await read();
 if(valid(data)){
  try{
   const body=JSON.stringify(data);
   if(new TextEncoder().encode(body).byteLength<=MAX_BYTES){
    await cache.put(key,new Response(body,{headers:{
     "content-type":"application/json","cache-control":"public, max-age="+ttlSeconds,
     "x-gth-catalogue-until":String(now()+ttlSeconds*1000),
    }}));
   }
  }catch{/* never turn a successful public data read into an error */}
 }
 return data;
}
export function isObject(data:unknown):data is Record<string,unknown>{
 return data!==null&&typeof data==="object"&&!Array.isArray(data);
}
