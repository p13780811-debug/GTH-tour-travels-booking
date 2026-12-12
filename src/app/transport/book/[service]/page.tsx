import type {Metadata} from "next";
import {notFound,redirect} from "next/navigation";
import TransportPage from "../../page";
import {TRANSPORT_BOOKING_SERVICES,readTransportMarketplace,type TransportBookingService,type MarketplaceMode} from "@/lib/travel/transport-marketplace-context";
import {resolveWorldwideAirport} from "@/lib/flights/worldwide-airports.server";
import {readFlightComparison,whiteLabelFlightHref} from "@/lib/flights/partner-comparison";
export const metadata:Metadata={title:"Transport booking workspace | GTH PRO",robots:{index:false,follow:true}};
type Params=Record<string,string|string[]|undefined>;
const services:Record<TransportBookingService,{mode:MarketplaceMode;supplier?:string;railRegion?:string}>={
 train:{mode:"train"},bus:{mode:"bus"},cars:{mode:"cars"},qeeq:{mode:"cars",supplier:"qeeq"},localrent:{mode:"cars",supplier:"localrent"},
 transfer:{mode:"transfer",supplier:"options"},kiwitaxi:{mode:"transfer",supplier:"options"},intui:{mode:"transfer",supplier:"airport"},"quick-transfer":{mode:"transfer",supplier:"compact"},"other-transfer":{mode:"transfer",supplier:"additional"},
 "airport-train":{mode:"train",railRegion:"worldwide"},"airport-bus":{mode:"bus"},pass:{mode:"pass"},ferry:{mode:"ferry"},cruise:{mode:"cruise"},flight:{mode:"flight"},kiwi:{mode:"kiwi"},
};
export default async function DedicatedTransportPage({params,searchParams}:{params:Promise<{service:string}>;searchParams:Promise<Params>}){
 const {service}=await params;
 if(!TRANSPORT_BOOKING_SERVICES.some(value=>value===service))notFound();
 const config=services[service as TransportBookingService],raw=await searchParams;
 const {journey}=readTransportMarketplace({...raw,mode:config.mode});
 if(service==="flight"){
  const origin=(await resolveWorldwideAirport(journey.from).catch(()=>null))?.code??"",destination=(await resolveWorldwideAirport(journey.to).catch(()=>null))?.code??"";
  const {context}=readFlightComparison({origin,destination,departDate:journey.date,returnDate:journey.returnDate,people:journey.people,currency:journey.currency});
  const result=whiteLabelFlightHref(context,"web");
  if(result)redirect(result);
  const query=new URLSearchParams();
  if(origin)query.set("origin",origin);if(destination)query.set("destination",destination);
  if(journey.date)query.set("departDate",journey.date);if(journey.returnDate)query.set("returnDate",journey.returnDate);
  if(journey.people)query.set("people",journey.people);if(journey.currency)query.set("currency",journey.currency);
  const city=journey.to.replace(/,\s*[A-Z]{2}$/,"");
  if(!destination&&/^[\p{L}\p{M} .'-]{2,80}$/u.test(city))query.set("destinationCity",city);
  redirect("/flights?"+query.toString()+"#flight-search");
 }
 if(service==="cruise"){
  const city=journey.to.replace(/,\s*[A-Z]{2}$/,"");
  redirect("/cruises"+(city?"?"+new URLSearchParams({destination:city}):"")+"#cruise-options");
 }
 return <TransportPage searchParams={Promise.resolve({...raw,mode:config.mode,view:"booking",supplier:config.supplier,railRegion:config.railRegion??(raw.railRegion==="worldwide"?"worldwide":undefined)})}/>;
}
