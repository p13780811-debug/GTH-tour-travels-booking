import {tripArrivalHotelHref} from "./trip-direct-affiliate";
import {HOTEL_BOOKING_ORIGIN,normalizeHotelOccupancies} from "./hotel-whitelabel";

/** Reuse the existing arrival hotel contract only after the first-party
 * comparison endpoint has validated the submitted intent. Never substitute
 * an unknown city, missing dates or a different guest party. No network calls. */
export function tripHotelComparisonHref(query:URLSearchParams,primaryHref:string,now=new Date()):string|null{
 const city=query.get("city"),country=query.get("country"),checkin=query.get("checkin"),checkout=query.get("checkout");
 if(!city||!country||!checkin||!checkout)return null;
 try{
  const primary=new URL(primaryHref);
  if(primary.origin!==HOTEL_BOOKING_ORIGIN||primary.username||primary.password||primary.hash||
   !["/","/hotels"].includes(primary.pathname)||primary.searchParams.get("checkin")!==checkin||primary.searchParams.get("checkout")!==checkout)return null;
  const party=normalizeHotelOccupancies(JSON.parse(atob(primary.searchParams.get("occupancies")||"")));
  // Do not silently drop child ages or guess a multi-room occupancy contract.
  if(!party||party.length!==1||party.some(room=>room.children.length>0))return null;
  const currency=primary.searchParams.get("currency")||"";
  if(query.has("currency")&&query.get("currency")!==currency)return null;
  const target=tripArrivalHotelHref(city,country,checkin,checkout,String(party[0].adults),"1",currency,now);
  // The existing helper also supports free-text discovery. Direct comparison
  // requires the reviewed country-scoped numeric city identifier.
  return target&&/^\d+$/.test(new URL(target).searchParams.get("city")||"")?target:null;
 }catch{return null;}
}
