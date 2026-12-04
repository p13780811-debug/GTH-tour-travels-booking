import {nearbyTravelCity,sameTravelCity} from "./nearby-travel-area";
import {parseTourFilters,tourDiscoveryHref,type TourSearch} from "../tours/discovery";
import {uniqueSupplierProducts,type SupplierProduct} from "../tours/supplier-products";
import {partnerSearchHref,trackKlookDestination} from "../travel/partner-search";

type Area={city:string;country:string};
type Catalogue={items:SupplierProduct[];status:"ready"|"empty"|"unavailable"|"invalid"};
type ReadCatalogue=(city:string)=>Promise<Catalogue[]>;

export async function findAppExperienceProducts(area:Area,countryName:string,read:ReadCatalogue){
 const status:{city:string;unavailable:boolean}[]=[];
 const nearby=nearbyTravelCity(area);
 const cities=nearby&&!sameTravelCity(nearby,area.city)?[area.city,nearby]:[area.city];
 for(const city of cities){
  const batches=await read(city);
  const results=uniqueSupplierProducts(batches.filter(batch=>batch.status==="ready").flatMap(batch=>batch.items).filter(item=>
   sameTravelCity(item.city.name,city)&&item.city.country.normalize("NFKC").trim().toLowerCase()===countryName.normalize("NFKC").trim().toLowerCase()
  )).slice(0,10);
  const unavailable=batches.some(batch=>batch.status==="unavailable");
  status.push({city,unavailable});
  if(results.length)return {items:results,city,nearby,status};
 }
 return {items:[],city:null,nearby,status};
}

export function appExperienceDiscoveryHref(city:string,filters:TourSearch){
 const scoped=parseTourFilters({...filters,city,page:String(filters.page)});
 return scoped.ok?tourDiscoveryHref("/tours",scoped.filters):null;
}

export function appExperiencePartnerLinks(area:Area,nearby:string|null,countryName:string){
 // This is a verified supplier destination, not a tour, availability or dated search.
 const kolkata=area.country==="IN"&&(sameTravelCity(area.city,"Kolkata")||nearby==="Kolkata");
 const city=kolkata?trackKlookDestination(new URL("https://www.klook.com/en-IN/destination/c271-kolkata/1-things-to-do/"),"gth_app_experiences_kolkata"):null;
 const country=area.country==="IN"
  ?trackKlookDestination(new URL("https://www.klook.com/en-IN/destination/co1039-india/1-things-to-do/"),"gth_app_experiences_india")
  :partnerSearchHref("activities",countryName);
 return {city,country};
}
