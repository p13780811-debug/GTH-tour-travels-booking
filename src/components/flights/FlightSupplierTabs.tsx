import type {ComparisonSurface,FlightComparison} from "@/lib/flights/partner-comparison";
import {comparisonPath} from "@/lib/flights/partner-comparison";
import {tripFlightSearchHref} from "@/lib/travel/trip-direct-affiliate";

export default function FlightSupplierTabs({surface,trip,context,exactTripContext}:{surface:ComparisonSurface;trip:boolean;context:FlightComparison;exactTripContext?:FlightComparison|null}){
 const path=comparisonPath(surface);
 const itinerary=exactTripContext??context;
 const fields=new URLSearchParams();
 for(const key of ["origin","destination","departDate","returnDate","people","currency"] as const){if(itinerary[key])fields.set(key,itinerary[key]);}
 const primary=trip&&fields.has("origin")&&fields.has("destination")?path+"?"+fields.toString()+"#flight-comparison":path+"#flight-search";
 const secondary=new URLSearchParams(fields);secondary.set("engine","trip");
 const tripHref=exactTripContext?tripFlightSearchHref(exactTripContext.origin,exactTripContext.destination,exactTripContext.departDate,exactTripContext.people):null;
 return <nav aria-label="Flight search providers" className="flex flex-wrap items-center gap-2">
  <a href={primary} aria-current={!trip?"page":undefined} className={(!trip?"gth-btn-gold":"gth-btn")+" inline-flex min-h-11 items-center px-4 font-semibold"}>Aviasales</a>
  {tripHref?<a href={tripHref} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn inline-flex min-h-11 items-center px-4 font-semibold">Compare on Trip.com ↗</a>:
   <a href={path+"?"+secondary.toString()+"#flight-comparison"} aria-current={trip?"page":undefined} className={(trip?"gth-btn-gold":"gth-btn")+" inline-flex min-h-11 items-center px-4 font-semibold"}>Trip.com flights</a>}
 </nav>;
}
