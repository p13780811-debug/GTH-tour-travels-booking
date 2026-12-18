import {cleanLinkPlace,linkDate} from "@/lib/router/deepLinkFactory";
import {readFlightComparison} from "@/lib/flights/partner-comparison";
import {readTransportMarketplace} from "@/lib/travel/transport-marketplace-context";
import {resolveReviewedHotelRoute} from "@/lib/travel/hotel-reviewed-destinations";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";

const allowed = {
  stays:["city","country","checkin","checkout","adults","rooms","currency"],
  flights:["origin","destination","departDate","returnDate","people"],
  transport:["service","from","to","date","people"],
  estate:["q"], tenders:["q"], tickets:["q"],
} as const;
type Mode=keyof typeof allowed;
const invalid=()=>new Response("Please check your search details and try again.",{status:400,headers:{"Cache-Control":"no-store","Content-Type":"text/plain; charset=utf-8"}});
const redirectTo=(path:string,query:Record<string,string>,hash="")=>new Response(null,{status:303,headers:{Location:path+"?"+new URLSearchParams(query)+hash,"Cache-Control":"no-store"}});

export function GET(request:Request){
  const url=new URL(request.url),p=url.searchParams,mode=p.get("mode");
  if(url.search.length>1800||!mode||!Object.hasOwn(allowed,mode))return invalid();
  const fields:readonly string[]=allowed[mode as Mode];
  for(const key of p.keys())if(p.getAll(key).length!==1||(key!=="mode"&&!fields.includes(key)))return invalid();
  const get=(key:string)=>p.get(key)??"";
  if(mode==="stays"){
    const city=cleanLinkPlace(get("city"),80),country=get("country").toUpperCase(),checkin=get("checkin"),checkout=get("checkout"),adults=get("adults");
    const a=linkDate(checkin),b=linkDate(checkout),today=linkDate(new Date().toISOString().slice(0,10));
    if(!city||!HOTEL_COUNTRIES.some(c=>c.code===country)||!Number.isFinite(a)||!Number.isFinite(b)||a<today||a>today+364*86400000||b<=a||b-a>90*86400000||!/^(?:[1-9]|1[0-9]|20)$/.test(adults))return invalid();
    const rooms=p.has("rooms")?get("rooms"):"1";
    if(!/^[1-8]$/.test(rooms)||+rooms>+adults)return invalid();
    const currency=get("currency")||"INR";
    if(!["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY"].includes(currency))return invalid();
    const stay=resolveReviewedHotelRoute({destination:city,countryCode:country,checkIn:checkin,checkOut:checkout,adults,rooms,currency});
    if(stay.status==="invalid")return invalid();
    if(stay.status==="ready")return new Response(null,{status:303,headers:{Location:stay.url,"Cache-Control":"no-store"}});
    return invalid(); // Saved fallback never sends an unmapped city through another search.
  }
  if(mode==="flights"){
    const query={origin:get("origin").toUpperCase(),destination:get("destination").toUpperCase(),departDate:get("departDate"),returnDate:get("returnDate"),people:get("people")};
    if(!readFlightComparison(query).valid)return invalid();
    return redirectTo("/flights",{...query,compare:"1"});
  }
  if(mode==="transport"){
    const service=get("service");
    if(!["train","bus","ferry"].includes(service))return invalid();
    const {journey,error}=readTransportMarketplace({mode:service,from:get("from"),to:get("to"),date:get("date"),people:get("people"),save:"1"});
    if(error||!/^[1-8]$/.test(get("people")))return invalid();
    return redirectTo("/transport",{mode:service,from:journey.from,to:journey.to,date:journey.date,people:journey.people},"#transport-workspace");
  }
  const q=cleanLinkPlace(get("q"),100);
  if(!q)return invalid();
  if(mode==="estate")return redirectTo("/real-estate",{query:q});
  if(mode==="tenders")return redirectTo("/tender",{q});
  return redirectTo("/tickets",{q});
}
