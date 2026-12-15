import "server-only";
import {configuredProviderUrl,isHopeGooCountry,isSafeProviderOutboundUrl} from "../router/providerRegistry";
import {preferredCurrencyForCountry} from "../router/edgeGeoAutoDetect";
import {validCountry} from "../tender/localization";
import {HOTEL_CURRENCY_OPTIONS} from "./hotel-currency";
import {cleanHotelDestination,resolveHotelRoute} from "./hotel-routing";
import {resolveReviewedHotelRoute} from "./hotel-reviewed-destinations";
import {normalizeHotelOccupancies,type HotelOccupancy} from "./hotel-whitelabel";
import {localHotelAlternativeHref} from "./klook-hotel-search";

export type HotelComparisonOption={
 id:"primary"|"city-network"|"market-network";
 capability:"city-search"|"destination-picker"|"city-browse"|"hosted-market-search";
 href:string;
 carriesStay:boolean;
};
const fields=new Set(["city","country","checkin","checkout","adults","rooms","occupancies","currency","catalogue"]);

// Additive, offline-reviewed catalog for the hotel workspace. The protected
// shared resolver retains its four existing city IDs and all stay validation.
// Only extend this catalog with an exact supplier-returned destination ID,
// explicit country, and dated provenance. No paid lookups, SDK or DB reads.
// Dubai: actual UAE city prediction recorded in Dec 8 supplier diagnostics
// for PR #333/#334 (not the airport or Dubai Islands prediction).
const ADDITIONAL_REVIEWED_PLACE_IDS:ReadonlyMap<string,string>=new Map([
 ["AE:dubai","ChIJRcbZaklDXz4RYlEphFBu5r0"],
]);
export function hotelComparisonOptions(query:URLSearchParams,now=new Date()):HotelComparisonOption[]|null{
 for(const key of query.keys()){
  if(!fields.has(key)||query.getAll(key).length!==1||!query.get(key))return null;
 }
 if(query.has("catalogue")&&query.get("catalogue")!=="1")return null;
 const city=cleanHotelDestination(query.get("city"));
 const country=validCountry(query.get("country"));
 if(!city||!country)return null;
 const currency=query.get("currency")||preferredCurrencyForCountry(country);
 if(!HOTEL_CURRENCY_OPTIONS.some(item=>item.code===currency))return null;
 const suppliedDate=query.has("checkin")||query.has("checkout");
 if(suppliedDate&&(!query.has("checkin")||!query.has("checkout")))return null;
 let occupancies:HotelOccupancy[]|undefined;
 const encoded=query.get("occupancies");
 if(encoded){
  if(encoded.length>1500||!/^[A-Za-z0-9+/=]+$/.test(encoded)||query.has("adults")||query.has("rooms"))return null;
  try{occupancies=normalizeHotelOccupancies(JSON.parse(atob(encoded)))??undefined;}catch{return null;}
  if(!occupancies)return null;
 }
 const resolve=query.get("catalogue")==="1"?resolveReviewedHotelRoute:resolveHotelRoute;
 const primary=resolve({destination:city,countryCode:country,currency,
  checkIn:query.get("checkin")??undefined,checkOut:query.get("checkout")??undefined,
  adults:query.get("adults")??undefined,rooms:query.get("rooms")??undefined,occupancies},now);
 if(primary.status==="invalid"||!isSafeProviderOutboundUrl("nuitee",primary.url))return null;
 let primaryHref=primary.url, exactCity=primary.status==="ready";
 if(primary.status==="unmapped"){
  const placeId=ADDITIONAL_REVIEWED_PLACE_IDS.get(country+":"+city.toLocaleLowerCase("en"));
  if(placeId){
   // Keep the protected resolver's validated dates, encoded room party,
   // currency, language and fixed origin. Only replace the picker path
   // with the documented city results path and the reviewed Place ID.
   const target=new URL(primary.url);
   if(target.pathname!=="/"||target.searchParams.has("placeId")||!/^ChIJ[A-Za-z0-9_-]{12,80}$/.test(placeId))return null;
   target.pathname="/hotels";target.searchParams.set("placeId",placeId);
   if(!isSafeProviderOutboundUrl("nuitee",target.href))return null;
   primaryHref=target.href;exactCity=true;
  }
 }
 const options:HotelComparisonOption[]=[{id:"primary",capability:exactCity?"city-search":"destination-picker",
  href:primaryHref,carriesStay:suppliedDate||!!occupancies||query.has("adults")||query.has("rooms")}];
 const cityNetwork=localHotelAlternativeHref(city,country);
 if(cityNetwork&&isSafeProviderOutboundUrl("klook",cityNetwork))options.push({id:"city-network",capability:"city-browse",href:cityNetwork,carriesStay:false});
 const marketNetwork=isHopeGooCountry(country)?configuredProviderUrl("hopegoo"):null;
 if(marketNetwork)options.push({id:"market-network",capability:"hosted-market-search",href:marketNetwork,carriesStay:false});
 return options;
}
