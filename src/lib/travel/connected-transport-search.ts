import {railBookingChoices} from "./rail-booking-choices";
import {lookupRailStation,railStationSeeds,type RailStation} from "./rail-stations";
import {findBookawayRoute} from "./bookaway-routes";
import {transportCityCountries,transportRoutes} from "./transport-console-data";
export type GroundMode="train"|"bus"|"ferry";
export type GroundIntent={mode:GroundMode;from:string;to:string;date:string;people:string};
export type GroundPlan={from:string;to:string;city:string;country:string;date:string;people:string;target:string|null;provider:"12go"|"bookaway"|null;prefilled:boolean;official:boolean;shortNotice:boolean};
const DAY=86400000;
const key=(s:string)=>s.normalize("NFKC").trim().toLowerCase();
const countries:Readonly<Record<string,string>>={...transportCityCountries,dubrovnik:"HR",split:"HR"};
const stationCities:Readonly<Record<string,string>>={CSMT:"Mumbai",LTT:"Mumbai",DR:"Mumbai",PNVL:"Panvel",HWH:"Howrah",SHM:"Kolkata",SDAH:"Kolkata",KOAA:"Kolkata",PUNE:"Pune",MAO:"Madgaon",THVM:"Thivim",NDLS:"New Delhi"};
const cityOf=(raw:string)=>{
 const m=raw.normalize("NFKC").trim().match(/^([\p{L}\p{M}\p{N} .’'-]{2,75})(?:, ([A-Z]{2}))?$/u);if(!m)return null;
 const name=m[1],k=key(name),country=Object.hasOwn(countries,k)?countries[k]:m[2];
 if(!country||m[2]&&m[2]!==country)return null;
 return {name,k,country};
};
export function connectedGroundPlan(i:GroundIntent,now=new Date(),stations:readonly RailStation[]=railStationSeeds):GroundPlan|null{
 const {mode,from,to,date,people}=i;
 if(!["train","bus","ferry"].includes(mode)||from.length>80||to.length>80||! /^[1-8]$/.test(people)||! /^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const departure=Date.parse(date+"T00:00:00Z"),today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(!Number.isFinite(departure)||new Date(departure).toISOString().slice(0,10)!==date||departure<today||departure>today+399*DAY||key(from)===key(to))return null;
 // Date-only search: use earliest possible departure in India, not a guessed train time.
 const early=Date.parse(date+"T00:00:00+05:30")-now.getTime()<4*DAY;
 if(mode==="train"&&(from.startsWith("IN-")||to.startsWith("IN-"))){
  const a=lookupRailStation(from,stations),b=lookupRailStation(to,stations);
  if(!a||!b)return null;
  const choice=railBookingChoices({from,to,date,people:Number(people)},now,stations);if(!choice)return null;
  const target=early?null:choice.partner;
  return {from:choice.from,to:choice.to,city:Object.hasOwn(stationCities,b.code)?stationCities[b.code]:"",country:"IN",date,people,target,provider:target?"12go":null,prefilled:!!target,official:true,shortNotice:early};
 }
 const a=cityOf(from),b=cityOf(to);if(!a||!b||a.k===b.k)return null;
 const india=mode==="train"&&a.country==="IN"&&b.country==="IN";
 const reviewed=Object.hasOwn(countries,a.k)&&Object.hasOwn(countries,b.k);
 const book=reviewed?findBookawayRoute(mode,a.name,b.name):undefined;
 const twelve=reviewed?transportRoutes.find(v=>v.mode===mode&&key(v.from)===a.k&&key(v.to)===b.k&&new URL(v.source).origin==="https://12go.asia"):undefined;
 let target:string|null=null,provider:GroundPlan["provider"]=null;
 if(twelve&&!(india&&early)){target="/go/transport/search?"+new URLSearchParams({mode,from:twelve.from,to:twelve.to,date,people});provider="12go";}
 else if(book){target="/go/transport/bookaway?"+new URLSearchParams({mode,from:book.from,to:book.to,date,people});provider="bookaway";}
 return {from:a.name,to:b.name,city:b.name,country:b.country,date,people,target,provider,prefilled:provider==="12go",official:india,shortNotice:india&&early};
}
