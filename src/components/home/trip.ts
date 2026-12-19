import {findHotelDestination} from "@/lib/travel/hotel-reviewed-destinations";
import {resolveHotelDates} from "@/lib/travel/hotel-routing";
import {airports} from "@/lib/travel/nuiteeAirportDirectory";
import {comparisonCurrencies,readFlightComparison} from "@/lib/flights/partner-comparison";
import {readTransportMarketplace,transportBookingHref} from "@/lib/travel/transport-marketplace-context";
import {EMPTY_TOUR_SEARCH,tourDiscoveryHref} from "@/lib/tours/discovery";

export type Trip={city:string;country:string;checkin:string;checkout:string;adults:string;rooms:string;currency:string;airport?:string};
export const tripKey="gth.home.trip.v1";
const fields=["city","country","checkin","checkout","adults","rooms","currency","airport"] as const;
export function gateway(city:string,country:string){
  return airports.find(a=>a.city===city&&a.countryCode===country);
}

// Reconstruct from a closed list. Never retain serialized input or widget data.
export function readTrip(input:URLSearchParams,now=new Date()):Trip|null{
  if(fields.some(k=>input.getAll(k).length>1))return null;
  const get=(k:typeof fields[number])=>input.get(k)??"";
  const city=get("city"),country=get("country"),airport=get("airport");
  const checkin=get("checkin"),checkout=get("checkout"),adults=get("adults"),rooms=get("rooms"),currency=get("currency");
  if(city.length>80||!/^([A-Z]{2})$/.test(country)||findHotelDestination(city,country)?.[0]!==city||
    (airport&&gateway(city,country)?.code!==airport)||!comparisonCurrencies.some(c=>c===currency)||
    !/^(?:[1-9]|1[0-9]|20)$/.test(adults)||! /^[1-8]$/.test(rooms)||+rooms>+adults||
    resolveHotelDates(checkin,checkout,now).defaulted||Date.parse(checkin)>Date.parse(now.toISOString().slice(0,10))+364*86400000)return null;
  return {city,country,checkin,checkout,adults,rooms,currency,...(airport?{airport}:{})};
}
export function restoreTrip(raw:string|null,now=new Date()){
  return raw&&raw.length<1024?readTrip(new URLSearchParams(raw),now):null;
}
export function stayHref(trip:Trip){
  const valid=readTrip(new URLSearchParams(trip));
  if(!valid)return null;
  const params=new URLSearchParams(valid);
  params.delete("airport");
  params.set("mode","stays");
  return "/home-search?"+params;
}
export function tourHref(city:string,currency=""){
  return tourDiscoveryHref("/tours",EMPTY_TOUR_SEARCH,"rail",{city,currency});
}
export function flightHref(destination:string,origin="",trip?:Trip|null){
  if(!airports.some(a=>a.code===destination)||origin===destination||
     (origin&&!airports.some(a=>a.code===origin)))return null;
  const {context}=readFlightComparison({origin,destination,currency:trip?.currency});
  const q=new URLSearchParams({destination:context.destination});
  if(origin)q.set("origin",context.origin);
  if(trip&&+trip.adults<=8)q.set("people",trip.adults);
  if(context.currency)q.set("currency",context.currency);
  // The local check-in day need not be the flight departure date.
  return "/flights?"+q;
}
export function arrivalTransfer(t:Trip){
  if(!t.airport||gateway(t.city,t.country)?.code!==t.airport||+t.adults>8)return null;
  const {journey,error}=readTransportMarketplace({mode:"transfer",from:t.airport,to:t.city+", "+t.country,
    date:t.checkin,people:t.adults,currency:t.currency,save:"1"});
  return error?null:transportBookingHref("kiwitaxi",journey);
}
