import "server-only";
import {isSafeProviderOutboundUrl} from "../router/providerRegistry";
import {preferredCurrencyForCountry} from "../router/edgeGeoAutoDetect";
import {validCountry} from "../tender/localization";
import {HOTEL_CURRENCY_OPTIONS} from "./hotel-currency";
import {cleanHotelDestination,resolveHotelRoute} from "./hotel-routing";
import {normalizeHotelOccupancies,type HotelOccupancy} from "./hotel-whitelabel";
import {localHotelAlternativeHref} from "./klook-hotel-search";
import {tripDestinationHotelHref} from "./trip-direct-affiliate";

export type HotelComparisonOption={
 id:"primary"|"city-network"|"market-network";
 capability:"city-search"|"destination-picker"|"city-browse"|"hosted-market-search";
 href:string;
 carriesStay:boolean;
};
const fields=new Set(["city","country","checkin","checkout","adults","rooms","occupancies","currency"]);
export function hotelComparisonOptions(query:URLSearchParams,now=new Date()):HotelComparisonOption[]|null{
 for(const key of query.keys()){
  if(!fields.has(key)||query.getAll(key).length!==1||!query.get(key))return null;
 }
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
 const primary=resolveHotelRoute({destination:city,countryCode:country,currency,
  checkIn:query.get("checkin")??undefined,checkOut:query.get("checkout")??undefined,
  adults:query.get("adults")??undefined,rooms:query.get("rooms")??undefined,occupancies},now);
 if(primary.status==="invalid"||!isSafeProviderOutboundUrl("nuitee",primary.url))return null;
 const options:HotelComparisonOption[]=[{id:"primary",capability:primary.status==="ready"?"city-search":"destination-picker",
  href:primary.url,carriesStay:suppliedDate||!!occupancies||query.has("adults")||query.has("rooms")}];
 const cityNetwork=localHotelAlternativeHref(city,country);
 if(cityNetwork&&isSafeProviderOutboundUrl("klook",cityNetwork))options.push({id:"city-network",capability:"city-browse",href:cityNetwork,carriesStay:false});
 // Use only the existing country-scoped, reviewed Trip.com hotel paths.
 // HopeGoo's generic campaign URL has no verified destination contract.
 const slug=city.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const marketNetwork=tripDestinationHotelHref(slug,country);
 if(marketNetwork)options.push({id:"market-network",capability:"city-browse",href:marketNetwork,carriesStay:false});
 return options;
}
