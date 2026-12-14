import {parseConnectedTrip} from "@/lib/travel/connected-trip";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";
import {normalizeHotelOccupancies,HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";
import {resolveHotelRoute} from "@/lib/travel/hotel-routing";
export const dynamic="force-dynamic";
const fields=new Set(["tripCountry","tripCity","tripStart","tripEnd","tripAdults","tripRooms","tripChildren","tripCurrency"]);
const invalid=()=>new Response("Please check your destination, dates and guest details, then return to the travel search.",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
/** Zero external requests. Only existing reviewed destination IDs are used. */
export function GET(request:Request){
 const url=new URL(request.url),params=url.searchParams;
 if(url.search.length>2048)return invalid();
 for(const key of params.keys())if(!fields.has(key)||params.getAll(key).length!==1)return invalid();
 for(const key of ["tripCountry","tripCity","tripStart","tripEnd","tripAdults","tripRooms","tripCurrency"])if(!params.get(key)?.trim())return invalid();
 const parsed=parseConnectedTrip(Object.fromEntries(params),HOTEL_COUNTRIES.map(item=>item.code));
 if(!parsed.ok)return invalid();
 const trip=parsed.trip;
 if(!trip.country||!trip.city||!trip.start||!trip.end)return invalid();
 const occupancies=normalizeHotelOccupancies([{adults:trip.adults,rooms:trip.rooms,children:trip.children}]);
 if(!occupancies)return invalid();
 const result=resolveHotelRoute({useOwnerCatalogue:true,destination:trip.city,countryCode:trip.country,checkIn:trip.start,checkOut:trip.end,occupancies,currency:trip.currency});
 if(result.status==="invalid"||result.datesDefaulted)return invalid();
 const target=new URL(result.url);
 if(target.origin!==HOTEL_BOOKING_ORIGIN||target.username||target.password||target.hash||!["/","/hotels"].includes(target.pathname))return invalid();
 return new Response(null,{status:303,headers:{Location:target.href,"Cache-Control":"no-store"}});
}
