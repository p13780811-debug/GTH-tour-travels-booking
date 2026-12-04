import {findBookawayRoute} from "@/lib/travel/bookaway-routes";
import {transportCityCountries,transportRoutes,type JourneyMode} from "@/lib/travel/transport-console-data";
import {cleanLinkPlace,linkDate} from "@/lib/router/deepLinkFactory";

const modes = new Set<string>(["train","bus","ferry","transfer"]);
const day=86_400_000;
const normalize=(value:string)=>value.toLocaleLowerCase("en");
const additionalCountries:Readonly<Record<string,string>>={dubrovnik:"HR",split:"HR"};
const additional12Go=new Set(["train:bangkok:chiang mai","ferry:koh phi phi:phuket"]);
// Exact direction and mode were checked on public supplier pages:
// Klook's Tokyo-to-Kyoto rail, Bangkok-to-Pattaya private transfers, and
// Phuket/Phi Phi ferry product (both directions). Opening the existing Klook
// adapter is discovery only; supplier dates and passengers are not prefilled.
const klookRoutes=new Set(["train:tokyo:kyoto","transfer:bangkok:pattaya","ferry:phuket:koh phi phi","ferry:koh phi phi:phuket"]);

function place(value:string){
 const clean=cleanLinkPlace(value,80);
 const found=clean?.match(/^([\p{L}\p{M}\p{N} .’'-]{2,75})(?:, ([A-Za-z]{2}))?$/u);
 if(!clean||!found)return null;
 const name=found[1].trim(),key=normalize(name);
 if(name.length<2)return null;
 const listed=Object.hasOwn(transportCityCountries,key)?transportCityCountries[key]:Object.hasOwn(additionalCountries,key)?additionalCountries[key]:null;
 const supplied=found[2]?.toUpperCase();
 return {original:clean,name,key,reviewedCountry:!!listed&&(!supplied||listed===supplied)};
}

export function transportComparison({mode,from,to,date,people}:{
 mode:JourneyMode;from:string;to:string;date:string;people:number;
},now=new Date()){
 const origin=place(from),destination=place(to),departure=linkDate(date),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
 if(!origin||!destination||origin.key===destination.key||!modes.has(mode)||!Number.isFinite(departure)||
    departure<today||departure>today+399*day||!Number.isInteger(people)||people<1||people>8)return null;
 const key=mode+":"+origin.key+":"+destination.key;
 const countryMatched=origin.reviewedCountry&&destination.reviewedCountry;
 const listed12Go=countryMatched&&(additional12Go.has(key)||transportRoutes.some(r=>r.mode===mode&&
   normalize(r.from)===origin.key&&normalize(r.to)===destination.key&&r.source.startsWith("https://12go.asia/")));
 const bookaway=countryMatched?findBookawayRoute(mode,origin.name,destination.name):undefined;
 const klook=countryMatched&&klookRoutes.has(key);
 const params=new URLSearchParams({mode,from:origin.original,to:destination.original,date,people:String(people)});
 const retained={mode,from:origin.original,to:destination.original,date,people};
 const klookParams=new URLSearchParams(params);klookParams.set("option","alternative");
 // These are only links to the established first-party transport gateway.
 // Its validated provider contract still decides whether the handoff is safe.
 return {retained,
  expressHref:listed12Go?"/go/transport/reserve?"+params.toString():null,
  // The existing Bookaway checkout does not support the complete itinerary.
  // The exact reviewed editorial route can be consulted, not called booking.
  bookawaySource:bookaway?"https://www.bookaway.com"+bookaway.path:null,
  discoveryHref:klook?"/go/transport/reserve?"+klookParams.toString():null,
 };
}
