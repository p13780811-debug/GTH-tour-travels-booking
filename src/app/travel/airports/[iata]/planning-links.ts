import "server-only";
import type {AirportRecord} from "@/lib/travel/nuiteeAirportDirectory";
import {resolveRegionPartners,type PartnerCandidate,type PartnerVertical} from "@/lib/travel/region-partner-routing";
import {transportBookingHref,readTransportMarketplace} from "@/lib/travel/transport-marketplace-context";

/** Curated airport identity drives existing first-party discovery entry points.
 * Eligibility here refers to an available search entry, never a confirmed
 * supplier route, hotel distance, vehicle, fare or booking.
 * The IATA code stays in flight/transfer context; hotel city is a search hint.
 */
export async function airportPlanningLinks(airport:AirportRecord){
 const origin=airport.code==="CCU"?"BOM":"CCU";
 const flight="/flights?"+new URLSearchParams({origin,destination:airport.code});
 const hotel="/hotels?"+new URLSearchParams({view:"booking",city:airport.city,country:airport.countryCode});
 const {journey}=readTransportMarketplace({mode:"transfer",from:airport.code,to:airport.city+", "+airport.countryCode});
 const transfers="/transfers";
 const context={country:airport.countryCode,city:airport.city};
 const candidate=(id:PartnerCandidate["id"],vertical:PartnerVertical,href:string):PartnerCandidate=>({id,vertical,href,...context,coverageVerified:true,attributionVerified:true});
 const rank=async(vertical:PartnerVertical,choices:PartnerCandidate[],fallback:string)=>{
  const result=await resolveRegionPartners({...context,vertical},choices);
  return result[0]?.href||fallback;
 };
 const [flights,hotels,transfer]=await Promise.all([
  rank("flights",[candidate("aviasales","flights",flight)],flight),
  rank("hotels",[candidate("nuitee","hotels",hotel)],hotel),
  rank("transfers",[candidate("kiwitaxi","transfers",transportBookingHref("kiwitaxi",journey)),candidate("intui","transfers",transportBookingHref("intui",journey))],transfers),
 ]);
 return {flights,hotels,transfer};
}
