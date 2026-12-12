// Reviewed anonymous HTML only. Regional Cache API, no paid resources.
// Never enable blanket HTML caching or override personalized Next responses.
import {previewAnonymousPage} from "./cloudflare-preview-public.mjs";
const STATIC=new Set(["/","/travel","/hotels","/real-estate","/real-estate/tools","/stadiums","/tickets","/tickets/sports"]);
const TOURS=new Set(["/tours","/activities"]);
const STABLE_SHELL=new Set(["/travel","/real-estate/tools"]);
const destinationDetail=path=>/^\/destinations\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)&&path.length<=154;
const resilientDetail=path=>(/^\/attractions\/osm\/(?:node|way|relation)-[1-9][0-9]{0,18}$/.test(path)||(/^\/mobility\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)&&path.length<=150));
const BLOCKED=["authorization","cookie","range","rsc","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch","next-action","x-middleware-prefetch","cf-access-jwt-assertion","if-none-match","if-modified-since","if-match","if-unmodified-since","if-range"];
const VARY=new Set(["accept-encoding","rsc","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch"]);
const LIMIT=1_500_000;

export function htmlCacheEntry(request,env,version){
 const previewRequest=previewAnonymousPage(request,env,{cacheOnly:true}),preview=Boolean(previewRequest);
 if(env.GTH_CLOUDFLARE_INGRESS!=="1"||! /^[a-zA-Z0-9_-]{1,100}$/.test(version||"")||request.method!=="GET")return null;
 if(!preview&&(env.VERCEL_ENV!=="production"||env.GTH_PUBLIC_LAUNCH_ENABLED!=="true"))return null;
 const countryHint=request.cf?.country;
 if(previewRequest)request=previewRequest;
 const url=new URL(request.url),path=url.pathname;
 if((!preview&&url.origin!=="https://www.gthproglobal.com")||url.search||BLOCKED.some(h=>request.headers.has(h)))return null;
 const accept=request.headers.get("accept")||"*/*";
 if(!accept.includes("text/html")&&!accept.includes("*/*"))return null;
 if(/(?:no-cache|no-store|max-age=0)/i.test(request.headers.get("cache-control")||"")||/no-cache/i.test(request.headers.get("pragma")||""))return null;
 if(!STATIC.has(path)&&!TOURS.has(path)&&path!=="/tender"&&path!=="/flights"&&!destinationDetail(path)&&!resilientDetail(path)&&!preview)return null;
 const key=new URL(url.origin);
 key.pathname=(preview?"/__gth_preview_public_html_v1/":"/__gth_public_html_v2/")+version+path;
 if(path==="/tender"){
  // Server-side tender localization uses country and Accept-Language.
  // Use trusted Cloudflare country, never an arbitrary visitor geo header.
  const country=typeof countryHint==="string"&&/^[A-Z]{2}$/.test(countryHint)?countryHint:"";
  const lang=request.headers.get("accept-language")||"";
  if(lang.length>128||!/^[a-zA-Z0-9,;= ._*-]*$/.test(lang))return null;
  const headers=new Headers(request.headers);
  headers.delete("x-vercel-ip-country");
  if(country)headers.set("x-vercel-ip-country",country);
  key.searchParams.set("country",country);
  key.searchParams.set("lang",lang);
  return {key:new Request(key),path,request:new Request(request,{headers}),localized:true,preview};
 }
 return {key:new Request(key),path,request,localized:false,preview};
}

function safeHtml(response,preview=false){
 if(response.status!==200||!response.body||Number(response.headers.get("content-length"))>LIMIT||response.headers.has("set-cookie")||response.headers.has("www-authenticate")||response.headers.has("content-range")||!/^(?:text\/html)(?:;|$)/i.test(response.headers.get("content-type")||""))return false;
 if(!preview&&/noindex|none/i.test(response.headers.get("x-robots-tag")||""))return false;
 if(response.headers.get("content-encoding")&&!/^identity$/i.test(response.headers.get("content-encoding")))return false;
 if(response.headers.get("content-security-policy")?.includes("'nonce-"))return false;
 return !(response.headers.get("vary")||"").split(",").some(x=>x.trim()&&!VARY.has(x.trim().toLowerCase())&&x.trim().toLowerCase()!=="accept-language");
}

export function staticHtmlTTL(response,entry){
 if(!safeHtml(response,entry.preview))return 0;
 // Preview never skips catalogue completeness checks for dynamic supplier pages.
 if(!(STATIC.has(entry.path)||STABLE_SHELL.has(entry.path)||entry.preview&&response.headers.get("x-gth-static-shell")==="build"))return 0;
 if((response.headers.get("vary")||"").toLowerCase().includes("accept-language"))return 0;
 // Built shells have no personalized data and hard expiry from the build.
 if(response.headers.get("x-gth-static-shell")==="build"){
  const end=response.headers.get("x-gth-shell-expires");
  return end==="never"?(STABLE_SHELL.has(entry.path)?86400:900):Math.max(0,Math.min(900,Math.floor((Number(end)-Date.now())/1000)-1));
 }
 const cc=response.headers.get("cache-control")||"";
 if(/\b(?:private|no-store|no-cache)\b/i.test(cc))return 0;
 const m=cc.match(/(?:^|,)\s*s-maxage=(\d+)/i);
 return m?Math.min(900,Number(m[1])):0;
}

// The original response is never delayed for catalogue cache validation.
// Keep all cache work in the originating request lifetime and cancel the
// duplicate stream at the 2.5s deadline. Cache API has no separate I/O signal.
function cacheBackground(ctx,task){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),2500);
 ctx.waitUntil(Promise.resolve().then(()=>task(controller.signal)).catch(()=>{}).finally(()=>clearTimeout(timer)));
}
async function boundedHTML(response,signal){
 const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,html="",cancelled=false;
 const cancel=()=>{if(!cancelled){cancelled=true;void reader.cancel().catch(()=>{});}};
 signal.addEventListener("abort",cancel,{once:true});
 try{
  if(signal.aborted||Number(response.headers.get("content-length"))>LIMIT){cancel();return null;}
  for(;;){
   const {done,value}=await reader.read();if(signal.aborted)return null;if(done)break;
   bytes+=value.byteLength;if(bytes>LIMIT){cancel();return null;}
   html+=decoder.decode(value,{stream:true});
  }
  return html+decoder.decode();
 }catch{return null;}finally{signal.removeEventListener("abort",cancel);reader.releaseLock();}
}

export function catalogueHTMLTTL(html,path,now=Date.now(),preview=false){
 if(typeof html!=="string"||!/^<!doctype html>/i.test(html)||!/<\/html>/i.test(html)||/NEXT_HTTP_ERROR_FALLBACK|BAILOUT_TO_CLIENT_SIDE_RENDERING|Application error: a server-side exception|data-dgst=/i.test(html)||!preview&&/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html))return 0;
 if(resilientDetail(path))return /<main\b[^>]*\bdata-gth-public-route-ready="1"/.test(html)?3600:0;
 if(TOURS.has(path)){
  if(!html.includes('data-gth-public-supplier-ready="1"')||!html.includes('data-gth-public-directory-ready="1"'))return 0;
  return 120;
 }
 if(path==="/flights")return html.includes('data-gth-flight-page="true"')&&html.includes('id="journey-search"')?300:0;
 if(destinationDetail(path))return html.includes('data-gth-public-destination-ready="1"')&&html.includes('data-gth-public-destination-suppliers-ready="1"')?120:0;
 if(path==="/tender"){
  const m=html.match(/<main\b[^>]*\bdata-gth-public-tender-until="([0-9]{13})"/);
  return m?Math.max(0,Math.min(60,Math.floor((Number(m[1])-now)/1000)-1)):0;
 }
 return 0;
}

function outward(response,entry,ttl,hit){
 const headers=new Headers(response.headers);
 headers.delete("x-gth-html-cache-until");headers.delete("x-gth-shell-expires");
 headers.set("X-GTH-HTML-Cache",hit?"HIT":"MISS");
 if(entry.preview){
  headers.set("Cache-Control","private, no-store");headers.set("CDN-Cache-Control","no-store");headers.set("Cloudflare-CDN-Cache-Control","no-store");headers.set("X-Robots-Tag","noindex, nofollow");
  return new Response(response.body,{status:200,headers});
 }
 headers.set("Vary","Accept, Accept-Encoding, Cookie, Authorization, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch"+(entry.localized?", Accept-Language":""));
 // Tender is cached only under its internal country/language variant, not
 // advertised as a shared URL-cache response to browsers or external CDNs.
 if(resilientDetail(entry.path)&&!entry.localized){
  const policy="public, s-maxage="+Math.min(ttl,3600)+", stale-while-revalidate=86400";
  headers.set("Cache-Control",policy);headers.set("CDN-Cache-Control",policy);headers.set("Cloudflare-CDN-Cache-Control",policy);
  return new Response(response.body,{status:200,headers});
 }
 headers.set("Cache-Control",entry.localized?"private, no-store":"public, max-age=0, must-revalidate");
 // The 24h build-versioned regional shell key cannot outlive its build.
 // External unversioned HTML stays short-lived to avoid stale chunk URLs
 // after deploy. Never advertise stale inventory or seven-day old tenders.
 const edge=entry.localized?"no-store":"public, s-maxage="+Math.min(ttl,900);
 headers.set("CDN-Cache-Control",edge);headers.set("Cloudflare-CDN-Cache-Control",edge);
 return new Response(response.body,{status:200,headers});
}

async function store(cache,entry,response,ttl,signal){
 if(signal.aborted||!Number.isFinite(ttl)||ttl<1)return;
 const h=new Headers(response.headers);
 h.delete("content-length");h.delete("etag");h.delete("content-encoding");
 h.delete("CDN-Cache-Control");h.delete("Cloudflare-CDN-Cache-Control");
 h.delete("vary");h.set("cache-control","public, max-age="+ttl);
 h.set("x-gth-html-cache-until",String(Date.now()+ttl*1000));
 const body=response.body?.pipeThrough(new TransformStream(),{signal});
 await cache.put(entry.key,new Response(body,{status:200,headers:h}));
}

export async function publicHtmlResponse(request,env,ctx,version,render,cache=globalThis.caches?.default){
 const entry=htmlCacheEntry(request,env,version);
 if(!entry||!cache)return render(entry?.preview?request:entry?.request??request);
 try{
  const hit=await cache.match(entry.key);
  const remaining=hit?Math.floor((Number(hit.headers.get("x-gth-html-cache-until"))-Date.now())/1000):0;
  if(hit&&safeHtml(hit,entry.preview)&&remaining>0)return outward(hit,entry,remaining,true);
 }catch{/* Cache failures never prevent original rendering. */}
 const response=await render(entry.request);
 if(!safeHtml(response,entry.preview)||(!entry.localized&&(response.headers.get("vary")||"").toLowerCase().includes("accept-language")))return response;
 if(resilientDetail(entry.path)&&/\b(?:private|no-store|no-cache)\b/i.test(response.headers.get("cache-control")||""))return response;
 const ttl=staticHtmlTTL(response,entry);
 if(ttl>0){
  try{
   const copy=response.clone();
   cacheBackground(ctx,async signal=>{
    const html=await boundedHTML(copy,signal);
    if(html!==null&&!signal.aborted)await store(cache,entry,new Response(html,{status:200,headers:copy.headers}),ttl,signal);
   });
  }catch{}
  return outward(response,entry,ttl,false);
 }
 if(STATIC.has(entry.path))return response;
 // Stream the original response immediately. Validate a bounded copy after
 // rendering; incomplete/degraded catalogues cannot populate shared cache.
 try{
  const copy=response.clone();
  cacheBackground(ctx,async signal=>{
   const html=await boundedHTML(copy,signal),seconds=catalogueHTMLTTL(html,entry.path,Date.now(),entry.preview);
   if(seconds>0&&!signal.aborted)await store(cache,entry,new Response(html,{status:200,headers:copy.headers}),seconds,signal);
  });
 }catch{}
 return response;
}
