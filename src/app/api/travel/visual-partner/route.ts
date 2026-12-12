import {NextResponse} from "next/server";
import {cleanLinkPlace} from "@/lib/router/deepLinkFactory";
import {trackKlookDestination} from "@/lib/travel/partner-search";
import {GETYOURGUIDE_PARTNER_ID} from "@/lib/travel/cruise-provider-search";
export function GET(request:Request){
 const p=new URL(request.url).searchParams;
 const invalid=()=>NextResponse.json({error:"Invalid destination"},{status:400});
 if([...p.keys()].some(k=>!["provider","city","country","title"].includes(k)||p.getAll(k).length!==1))return invalid();
 const city=cleanLinkPlace(p.get("city"),80),country=cleanLinkPlace(p.get("country"),100),title=p.has("title")?cleanLinkPlace(p.get("title"),160):null;
 if(!city||!country||(p.has("title")&&!title))return invalid();
 const query=[title,city,country].filter(Boolean).join(" ");
 let target:string|null=null;
 if(p.get("provider")==="klook"){
  const u=new URL("https://www.klook.com/en-IN/search/result/");u.searchParams.set("query",query);
  target=trackKlookDestination(u,"gth_visual_sights");
 }else if(p.get("provider")==="guide"){
  const u=new URL("https://www.getyourguide.com/s/");
  u.search=new URLSearchParams({q:query,partner_id:GETYOURGUIDE_PARTNER_ID,utm_medium:"online_publisher",cmp:"gth_visual_sights"}).toString();target=u.href;
 }
 if(!target)return invalid();
 const response=NextResponse.redirect(target,302);
 response.headers.set("Cache-Control","no-store");response.headers.set("X-Robots-Tag","noindex, nofollow");response.headers.set("Referrer-Policy","no-referrer");
 return response;
}
