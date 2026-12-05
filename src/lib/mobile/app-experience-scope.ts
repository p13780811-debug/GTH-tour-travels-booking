import {nearbyTravelCity,sameTravelCity} from "./nearby-travel-area";
import {parseTourFilters,tourDiscoveryHref,type TourSearch} from "../tours/discovery";
import {uniqueSupplierProducts,type SupplierProduct} from "../tours/supplier-products";
import {partnerSearchHref} from "../travel/partner-search";
import {reviewedKlookExperienceHref} from "../tours/destination-partner-catalog";

type Area={city:string;country:string};
type Catalogue={items:SupplierProduct[];status:"ready"|"empty"|"unavailable"|"invalid"};
type ReadCatalogue=(city:string)=>Promise<Catalogue[]>;

export async function findAppExperienceProducts(area:Area,countryName:string,read:ReadCatalogue){
 const status:{city:string;unavailable:boolean;coverage:"ready"|"empty"|"partial"|"unavailable"}[]=[];
 const nearby=nearbyTravelCity(area);
 const cities=nearby&&!sameTravelCity(nearby,area.city)?[area.city,nearby]:[area.city];
 for(const city of cities){
  const batches=await read(city);
  const candidates=batches.filter(batch=>batch.status==="ready").flatMap(batch=>batch.items);
  const withinScope=candidates.filter(item=>sameTravelCity(item.city.name,city)&&item.city.country.normalize("NFKC").trim().toLowerCase()===countryName.normalize("NFKC").trim().toLowerCase());
  const results=uniqueSupplierProducts(withinScope).slice(0,10);
  const hasBadSource=batches.some(batch=>batch.status==="unavailable"||batch.status==="invalid"||(batch.status==="ready"&&batch.items.length===0));
  const incomplete=hasBadSource||!batches.length||withinScope.length!==candidates.length;
  const coverage=incomplete?(results.length||batches.some(batch=>batch.status==="empty")?"partial":"unavailable"):(results.length?"ready":"empty");
  status.push({city,unavailable:hasBadSource||!batches.length,coverage});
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
 const city=kolkata?reviewedKlookExperienceHref("c271-kolkata","activities"):null;
 const country=area.country==="IN"
  ?reviewedKlookExperienceHref("co1039-india","activities")
  :partnerSearchHref("activities",countryName);
 return {city,country};
}
