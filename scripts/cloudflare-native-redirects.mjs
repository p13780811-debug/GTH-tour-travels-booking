// Reuse the existing supplier-safe pure validators; no Next handler or hotel API.
import {hotelWhiteLabelUrl,parseHotelBookingSearch} from "../src/lib/travel/hotel-whitelabel.ts";
import {resolveHotelRoute} from "../src/lib/travel/hotel-routing.ts";
import {transportDeepLink,contextualTransportHref} from "../src/lib/router/deepLinkFactory.ts";
import {publicSecurityHeaders} from "./cloudflare-shell-routing.mjs";
const hotelFields=["hotelId","placeId","city","destination","q","checkin","checkout","adults","rooms","occupancies","currency","country"];
function reply(body,status,headers={}){
 const response=new Response(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0",...headers}});
 const secured=publicSecurityHeaders(response);
 if(headers["Referrer-Policy"]==="no-referrer")secured.set("Referrer-Policy","no-referrer");
 return new Response(response.body,{status,headers:secured});
}
function hotelRedirect(params){
 for(const key of hotelFields)if(params.getAll(key).length>1)return reply("Ambiguous hotel booking parameters.",400);
 const existing=parseHotelBookingSearch(params);
 if(existing)return reply(null,307,{Location:hotelWhiteLabelUrl(existing)});
 if(params.has("occupancies"))return reply("Invalid or expired guest occupancy.",400);
 const result=resolveHotelRoute({
  hotelId:params.get("hotelId")??undefined,placeId:params.get("placeId")??undefined,
  destination:params.get("city")??params.get("destination")??params.get("q")??undefined,
  countryCode:params.get("country")??undefined,checkIn:params.get("checkin")??undefined,
  checkOut:params.get("checkout")??undefined,adults:params.get("adults")??undefined,
  rooms:params.get("rooms")??undefined,currency:params.get("currency")??undefined,
 });
 if(result.status==="invalid")return reply("Invalid hotel booking destination or supplier ID.",400,{"Content-Type":"text/plain; charset=utf-8"});
 return reply(null,307,{Location:result.url});
}
// Preserve 12Go's original HTTPS readiness probe and approved affiliate fallback.
const WHITE_LABEL_URL="https://transport.gthproglobal.com/";
async function transportRedirect(url,fetcher){
 const journey=transportDeepLink(url.searchParams);
 if(!journey)return reply(null,307,{Location:new URL(contextualTransportHref(url.searchParams),url).href,"Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow, noarchive"});
 let ready=false;
 try{
  const response=await fetcher(WHITE_LABEL_URL,{method:"GET",cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(3000),headers:{Accept:"text/html"}});
  ready=response.status>=200&&response.status<400;
  await response.body?.cancel();
 }catch{ready=false;}
 return reply(null,307,{Location:ready?journey.target:journey.fallback,"Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow, noarchive"});
}
export function nativeBookingRedirect(request,fetcher=fetch){
 if(request.method!=="GET")return null;
 const url=new URL(request.url);
 if(url.pathname==="/api/hotels/booking"){
  if(url.search.length>16384)return reply("Invalid hotel booking parameters.",400);
  return hotelRedirect(url.searchParams);
 }
 if(url.pathname==="/go/transport"||url.pathname==="/go/12go")return transportRedirect(url,fetcher);
 return null;
}
