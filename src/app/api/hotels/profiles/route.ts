import {hotelComparisonOptions} from "@/lib/travel/hotel-comparison";
import {cleanHotelDestination} from "@/lib/travel/hotel-routing";
import {parseHotelBookingSearch} from "@/lib/travel/hotel-whitelabel";
import {getCachedFlightHotelProfiles,getFreeHotelProfiles} from "@/lib/travel/nuitee-free-hotels";
import {buildHotelProfileCards} from "@/lib/travel/hotel-profile-cards";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
/** Explicit visitor action only. Default is durable cache-only. The optional
 * free-content refresh must be separately enabled after account entitlement
 * review; it reuses the existing shared budget, never a new supplier endpoint. */
export async function POST(request:Request){
 const deny=()=>Response.json({error:"Choose a valid destination, dates, guests and currency."},{status:400,headers});
 if(request.headers.get("sec-fetch-site")!=="same-origin"||!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||Number(request.headers.get("content-length")||0)>3000)return deny();
 let query:URLSearchParams;
 try{const body=await request.text();if(body.length>3000)return deny();query=new URLSearchParams(body);}catch{return deny();}
 if(!query.has("checkin")||!query.has("checkout"))return deny();
 const options=hotelComparisonOptions(query),city=cleanHotelDestination(query.get("city")),country=query.get("country");
 const primary=options?.find(item=>item.id==="primary");
 if(!city||!country||!primary)return deny();
 const target=new URL(primary.href),fields=new URLSearchParams(target.search);
 fields.delete("placeId");fields.set("hotelId","validation");
 const stay=parseHotelBookingSearch(fields);if(!stay)return deny();
 try{
  let page=await getCachedFlightHotelProfiles(country,city);
  if(!page.items.length&&process.env.GTH_HOTEL_PROFILE_FREE_REFRESH_ENABLED==="1"){
   page=await getFreeHotelProfiles(country,city,1);
  }
  const items=buildHotelProfileCards(page.items,city,country,stay);
  return Response.json({city,country,items,stale:page.stale===true,primaryHref:primary.href,exactCity:primary.capability==="city-search"},{headers});
 }catch{return Response.json({city,country,items:[],stale:false,primaryHref:primary.href,exactCity:primary.capability==="city-search",unavailable:true},{headers});}
}
