// OpenNext custom Worker: keep full framework fallback, bypass SSR only for
// reviewed anonymous read contracts and build-verified public page shells.
import "../packages/media-codec/register-workerd.mjs";
import handler from "../.open-next/worker.js";
export {HotelContentCache} from "./cloudflare-hotel-content.mjs";
export * from "../.open-next/worker.js";
import shells,{buildVersion} from "../.open-next/gth-shell-manifest.mjs";
import {serveStaticShell,publicSecurityHeaders,canonicalReadRedirect} from "./cloudflare-shell-routing.mjs";
import {previewAnonymousRead} from "./cloudflare-preview-public.mjs";
import {nativeBookingRedirect} from "./cloudflare-native-redirects.mjs";
import {publicLandingRequest} from "./cloudflare-landing-attribution.mjs";
import {publicHtmlResponse} from "./cloudflare-public-html-cache.mjs";
import {nativeRobots} from "./cloudflare-native-robots.mjs";
import {publicSitemapResponse} from "./cloudflare-sitemap-cache.mjs";
import {marketplaceGeoResponse} from "./cloudflare-marketplace-geo.mjs";
import {hotelGeoRequest} from "./cloudflare-hotel-geo.mjs";
import {nativePublicRead} from "./cloudflare-native-public-reads.mjs";
import {nativeTenderInput} from "./cloudflare-native-tender.mjs";
import {readPublicEdgeCache} from "../src/lib/security/public-edge-cache.ts";
import {isVulnerabilityProbe,probeNotFound} from "../src/lib/security/probe-path.ts";
import {pausedEstatePath,estatePausedResponse} from "../src/lib/real-estate/intake-public-boundary.ts";
const worker = {
 async fetch(request,env,ctx){
  if(isVulnerabilityProbe(new URL(request.url).pathname))return probeNotFound(request.method);
  const canonical=canonicalReadRedirect(request);
  if(canonical)return canonical;
  if(pausedEstatePath(new URL(request.url).pathname))return estatePausedResponse();
  const geo=marketplaceGeoResponse(request);
  if(geo)return geo;
  const booking=nativeBookingRedirect(request);
  if(booking)return await booking;
  const robots=nativeRobots(request,env);
  if(robots)return new Response(robots.body,{status:robots.status,headers:publicSecurityHeaders(robots)});
  const previewHotelAudit=new URL(request.url).hostname==="gth-pro-preview-20261126.p13780811.workers.dev"&&new URL(request.url).pathname==="/app/hotels"&&request.method==="GET";
  let shellOutcome="not-invoked";
  const render=async(request)=>{
  const url=new URL(request.url);
  if(url.hostname!=="gthproglobal.com"){
   const shell=await serveStaticShell(request,env.ASSETS,shells,previewHotelAudit?value=>{shellOutcome=value;}:undefined,env);
   if(shell)return shell;
   if(request.method==="GET"&&(url.pathname.startsWith("/api/mobility/")||url.pathname==="/api/stadiums/concierge"||url.pathname==="/api/tender")){
    // Access's sole cookie previously disabled both native/cache paths for these public APIs.
    // The sanitized request is scoped to the anonymous RLS reader and the preview-origin cache key.
    // Preserve the original request for every framework fallback, and never CDN-cache preview responses.
    const previewRead=previewAnonymousRead(request,env),readRequest=previewRead??request;
    const response=await readPublicEdgeCache(readRequest,env.GTH_CLOUDFLARE_INGRESS==="1")??await nativePublicRead(readRequest,env);
    if(response){
     const headers=publicSecurityHeaders(response);
     if(previewRead){
      headers.set("Cache-Control","private, no-store");
      headers.set("CDN-Cache-Control","no-store");
      headers.set("Cloudflare-CDN-Cache-Control","no-store");
      headers.set("X-Robots-Tag","noindex, nofollow");
     }
     return new Response(response.body,{status:response.status,headers});
    }
   }
  }
  // Only the framework request receives trusted geo metadata; shell/cache keys
  // remain based on the original request. Strip spoofed client headers first.
  const forwardedHeaders=new Headers(request.headers);
  for(const key of ["cf-ipcountry","cf-ipcity","x-vercel-ip-country","x-vercel-ip-city"])forwardedHeaders.delete(key);
  const metadata=request.cf;
  if(typeof metadata?.country==="string"&&/^[A-Z]{2}$/.test(metadata.country)){
   forwardedHeaders.set("cf-ipcountry",metadata.country);
   if(typeof metadata.city==="string"&&metadata.city.length<=100&&!/[\u0000-\u001f\u007f]/u.test(metadata.city))forwardedHeaders.set("cf-ipcity",encodeURIComponent(metadata.city));
  }
  const frameworkRequest=new Request(request,{headers:forwardedHeaders});
  return handler.fetch(url.pathname==="/api/hotels/discovery"&&request.method==="GET"?hotelGeoRequest(request):frameworkRequest,env,ctx);
  };
  const response=await publicSitemapResponse(request,env,ctx,()=>publicHtmlResponse(publicLandingRequest(request,env,buildVersion),env,ctx,buildVersion,render));
  if(previewHotelAudit){
   const headers=new Headers(response.headers);
   headers.set("X-GTH-Preview-Hotel-Shell",shellOutcome);
   headers.set("Cache-Control","private, no-store");
   return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
  // Protected preview only: report fixed eligibility flags, never credentials,
  // cookie values, user identity, request headers or private bindings.
  const auditUrl=new URL(request.url);
  if(auditUrl.hostname==="gth-pro-preview-20261126.p13780811.workers.dev"&&auditUrl.pathname==="/api/tender"&&request.method==="GET"){
   const headers=new Headers(response.headers);
   const flags=[
    env.GTH_CLOUDFLARE_INGRESS==="1"?"ingress=1":"ingress=0",
    nativeTenderInput(request,env)?"eligible=1":"eligible=0",
    request.headers.has("cookie")?"cookie=1":"cookie=0",
    request.headers.has("authorization")?"auth=1":"auth=0",
    request.headers.has("rsc")?"rsc=1":"rsc=0",
    request.headers.has("range")?"range=1":"range=0",
    request.headers.has("cf-access-jwt-assertion")?"access=1":"access=0",
   ];
   headers.set("X-GTH-Preview-Tender-Diagnostic",flags.join(";"));
   headers.set("Cache-Control","private, no-store");
   return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
  return response;
 }
};
export default worker;
