import {NextResponse} from "next/server";
import {cleanLinkPlace} from "@/lib/router/deepLinkFactory";
import {visualPartnerSearch} from "@/lib/travel/visual-partner-search";
export function GET(request:Request){
 const p=new URL(request.url).searchParams;
 const invalid=()=>NextResponse.json({error:"Invalid destination"},{status:400});
 if([...p.keys()].some(k=>!["provider","city","country","title"].includes(k)||p.getAll(k).length!==1))return invalid();
 const city=cleanLinkPlace(p.get("city"),80),country=cleanLinkPlace(p.get("country"),100),title=p.has("title")?cleanLinkPlace(p.get("title"),160):null;
 if(!city||!country||(p.has("title")&&!title))return invalid();
 const target=visualPartnerSearch(p.get("provider"),city,country,title);
 if(!target)return invalid();
 const response=NextResponse.redirect(target,302);
 response.headers.set("Cache-Control","no-store");response.headers.set("X-Robots-Tag","noindex, nofollow");response.headers.set("Referrer-Policy","no-referrer");
 return response;
}
