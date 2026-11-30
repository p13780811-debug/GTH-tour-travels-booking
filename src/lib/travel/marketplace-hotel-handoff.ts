import {cleanHotelDestination,resolveHotelRoute} from "./hotel-routing";
import {tripDestinationHotelHref} from "./trip-direct-affiliate";
import {trackedHotelCityHref,localHotelAlternativeHref} from "./klook-hotel-search";

/** Reuse existing reviewed city mappings. Only fixed supplier origins and paths.
 * Trip.com publisher IDs were supplied by the owner, not API credentials.
 * The Gwalior public city listing is documented at:
 * https://www.trip.com/hotels/gwalior-hotels-list-60089/
 * Affiliate conversion and date-prefill on category links remain unverified. */
const tripCityListings:Readonly<Record<string,string>>={
 gwalior:"https://www.trip.com/hotels/gwalior-hotels-list-60089/",
};
export function marketplaceHotelHandoff(city:string,start:string,end:string,people:string,countryCode?:string):string|null{
 const destination=cleanHotelDestination(city);
 if(!destination||! /^[1-8]$/.test(people)||(countryCode!==undefined&&!/^[A-Z]{2}$/.test(countryCode)))return null;
 const currency=countryCode==="GB"?"GBP":countryCode==="JP"?"JPY":countryCode==="AU"?"AUD":countryCode==="CA"?"CAD":countryCode==="SG"?"SGD":countryCode==="AE"?"AED":countryCode&&["FR","DE","IT","ES","NL","BE","PT","AT","IE","FI","GR","LU","SK","SI","HR","CY","MT","EE","LV","LT"].includes(countryCode)?"EUR":countryCode&&countryCode!=="IN"?"USD":"INR";
 const route=resolveHotelRoute({destination,countryCode,checkIn:start,checkOut:end,adults:people,rooms:"1",currency});
 if(route.status==="invalid")return null;
 if(route.status==="ready")return route.url;
 const key=destination.toLocaleLowerCase("en");
 const alternative=trackedHotelCityHref(destination,countryCode)||(key==="kolkata"&&(!countryCode||countryCode==="IN")?localHotelAlternativeHref(destination,"IN"):null);
 if(alternative)return alternative;
 const mapped=countryCode?tripDestinationHotelHref(key.replace(/\s+/g,"-"),countryCode):null;
 if(mapped)return mapped;
 if((!countryCode||countryCode==="IN")&&Object.hasOwn(tripCityListings,key)){
  const url=new URL(tripCityListings[key]);
  url.searchParams.set("Allianceid","11527727");url.searchParams.set("SID","337245420");
  url.searchParams.set("trip_sub1","");url.searchParams.set("trip_sub3","D21684595");
  return url.href;
 }
 // No arbitrary city ID guessing. Unknown destinations still need the official
 // selector. Preserve the supplied city, dates and guests in the GTH route.
 return "/app/hotels?"+new URLSearchParams({view:"booking",city:destination,...(countryCode?{country:countryCode}:{}),checkin:start,checkout:end,adults:people,rooms:"1",currency});
}
