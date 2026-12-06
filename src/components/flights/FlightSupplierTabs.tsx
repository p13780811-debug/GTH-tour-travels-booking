import type {ComparisonSurface,FlightComparison} from "@/lib/flights/partner-comparison";
import {comparisonPath} from "@/lib/flights/partner-comparison";
import {tripFlightSearchHref} from "@/lib/travel/trip-direct-affiliate";

export default function FlightSupplierTabs({surface,trip,context,exactTripContext,currentFlightSearch}:{surface:ComparisonSurface;trip:boolean;context:FlightComparison;exactTripContext?:FlightComparison|null;currentFlightSearch?:unknown}){
 const path=comparisonPath(surface);
 const itinerary=exactTripContext??context;
 const fields=new URLSearchParams();
 for(const key of ["origin","destination","departDate","returnDate","people","currency"] as const){if(itinerary[key])fields.set(key,itinerary[key]);}
 const nativeToken=typeof currentFlightSearch==="string"&&/^[A-Za-z0-9]{10,40}$/.test(currentFlightSearch)?currentFlightSearch:null;
 const primary=nativeToken?path+"?"+new URLSearchParams({flightSearch:nativeToken})+"#flight-search":trip&&fields.has("origin")&&fields.has("destination")?path+"?"+fields.toString()+"#flight-comparison":path+"#flight-search";
 const secondary=new URLSearchParams(fields);secondary.set("engine","trip");
 const tripHref=exactTripContext?tripFlightSearchHref(exactTripContext.origin,exactTripContext.destination,exactTripContext.departDate,exactTripContext.people):null;
 return <nav aria-label="Flight search and fare comparison" className="flex flex-wrap items-center gap-2">
  <a href={primary} aria-current={!trip?"page":undefined} className={(!trip?"gth-btn-gold":"gth-btn")+" inline-flex items-center"}>Search Flights</a>
  {tripHref?<a href={tripHref} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn inline-flex items-center">Compare Fares ↗</a>:
   <a href={path+"?"+secondary.toString()+"#flight-comparison"} aria-current={trip?"page":undefined} className={(trip?"gth-btn-gold":"gth-btn")+" inline-flex items-center"}>Compare Fares</a>}
 </nav>;
}
