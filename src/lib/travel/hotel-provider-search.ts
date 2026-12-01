import { resolveHotelRoute } from "./hotel-routing";
import { contextualHotelHref, cardStay } from "../router/deepLinkFactory";
export type HotelStaySelection={checkin?:string;checkout?:string;adults?:number;rooms?:number;currency?:string;locale?:string;country?:string};
export function hotelProviderSearchUrl(destination:string,stay:HotelStaySelection={}):string{
 const defaults=cardStay();
 const local=contextualHotelHref({city:destination,...stay});
 if(!local)return "/hotels?view=booking&bookingError=invalid-stay";
 const result=resolveHotelRoute({destination,countryCode:stay.country,checkIn:stay.checkin??defaults.checkin,checkOut:stay.checkout??defaults.checkout,adults:stay.adults??2,rooms:stay.rooms??1,currency:stay.currency});
 return result.status==="ready"?result.url:local;
}
