import {cleanHotelDestination,resolveHotelRoute} from "./hotel-routing";
import {contextualHotelHref,resolveLinkPreferences,nuiteeLinkLocale} from "../router/deepLinkFactory";
/** A city listing without dates/guests is not an eligible booking fallback. */
export function marketplaceHotelHandoff(city:string,start:string,end:string,people:string,countryCode?:string,preferences?:{currency?:string;locale?:string}):string|null{
 const destination=cleanHotelDestination(city);
 if(!destination||! /^[1-8]$/.test(people)||(countryCode!==undefined&&!/^[A-Z]{2}$/.test(countryCode)))return null;
 const prefs=resolveLinkPreferences({selected:preferences,destinationCountry:countryCode});
 const route=resolveHotelRoute({destination,countryCode,checkIn:start,checkOut:end,adults:people,rooms:"1",currency:prefs.currency});
 if(route.status==="invalid")return null;
 if(route.status==="ready"){
  const url=new URL(route.url);
  if(url.origin!=="https://hotel.gthproglobal.com")return null;
  url.searchParams.set("language",nuiteeLinkLocale(prefs.locale));
  return url.href;
 }
 const local=contextualHotelHref({city:destination,country:countryCode,checkin:start,checkout:end,adults:people,rooms:"1",...prefs});
 return local?"/app"+local:null;
}
