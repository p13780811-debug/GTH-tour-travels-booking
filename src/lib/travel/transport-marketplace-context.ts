import {cleanLinkCurrency,cleanLinkLocale,cleanLinkPlace,linkDate} from "../router/deepLinkFactory";

export const TRANSPORT_MARKETPLACE_MODES = ["flight","kiwi","train","bus","ferry","transfer","cars","cruise","pass"] as const;
export type MarketplaceMode = typeof TRANSPORT_MARKETPLACE_MODES[number];
export const TRANSPORT_BOOKING_SERVICES = ["train","bus","cars","qeeq","localrent","transfer","kiwitaxi","intui","quick-transfer","other-transfer","airport-train","airport-bus","pass","ferry","cruise","flight","kiwi"] as const;
export type TransportBookingService=typeof TRANSPORT_BOOKING_SERVICES[number];
export type JourneyContext = {from:string;to:string;date:string;returnDate:string;people:string;currency:string;locale:string};
const day = 86400000;

export function readTransportMarketplace(raw:Record<string,unknown>, now=new Date()) {
  const mode = TRANSPORT_MARKETPLACE_MODES.find(value=>value===raw.mode) ?? "train";
  const today=now.toISOString().slice(0,10);
  const latest=new Date(linkDate(today)+364*day).toISOString().slice(0,10);
  const dateValue=(value:unknown)=>typeof value==="string"&&Number.isFinite(linkDate(value))&&value>=today&&value<=latest?value:"";
  const from=cleanLinkPlace(raw.from,80)??"",to=cleanLinkPlace(raw.to,80)??"";
  const date=dateValue(raw.date),end=dateValue(raw.returnDate);
  const people=typeof raw.people==="string"&&/^[1-8]$/.test(raw.people)?raw.people:"1";
  const currency=cleanLinkCurrency(raw.currency)??"";
  const locale=cleanLinkLocale(raw.locale)??"";
  const returnDate=date&&end>date?end:"";
  const journey:JourneyContext={from,to,date,returnDate,people,currency,locale};
  const fieldsValid=Boolean(from&&to&&from.toLocaleLowerCase("en")!==to.toLocaleLowerCase("en")&&date&&
    (!raw.returnDate||returnDate)&&(!raw.people||raw.people===people)&&(!raw.currency||currency));
  const error=raw.save==="1"&&!fieldsValid?"Enter different locations, a valid travel date, and a later return date if needed.":"";
  return {mode,journey,today,latest,error,railFallback:mode==="train"&&raw.railFallback==="1",railSearch:mode==="train"&&raw.railSearch==="1"};
}

export function transportMarketplaceHref(mode:MarketplaceMode,journey:JourneyContext){
  const params=new URLSearchParams({mode});
  for(const [key,value] of Object.entries(journey))if(value)params.set(key,value);
  return "/transport?"+params.toString()+"#transport-workspace";
}

export function transportBookingHref(service:TransportBookingService,journey:JourneyContext,railRegion?:string){
 const params=new URLSearchParams();
 for(const [key,value] of Object.entries(journey))if(value)params.set(key,value);
 if(service==="train"&&railRegion==="worldwide")params.set("railRegion","worldwide");
 const query=params.toString();return "/transport/book/"+service+(query?"?"+query:"");
}
