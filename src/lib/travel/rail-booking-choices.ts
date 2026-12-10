import {lookupRailStation,railStationLabel,railStationSeeds,type RailStation} from "./rail-stations";

const DAY=86_400_000;
const irctc="https://www.irctc.co.in/nget";
const konkan="https://konkanrailway.com/sites/default/files/2026-06/Trains%20running%20on%20KR.pdf#page=2";
// Exact directions and product paths checked on the train-only provider pages.
// Never synthesize a provider URL from an arbitrary station or city name.
const links:Readonly<Record<string,readonly [string,string]>>=Object.freeze({
 "CSMT:MAO":["Mumbai CST","Madgaon"],"MAO:CSMT":["Madgaon","Mumbai CST"],
 "CSMT:PUNE":["Mumbai CST","Pune Jn"],"PUNE:CSMT":["Pune Jn","Mumbai CST"],
 "CSMT:THVM":["Mumbai CST","Thivim"],
});

export function railBookingChoices({from,to,date,people}:{from:string;to:string;date:string;people:number},
 now=new Date(),stations:readonly RailStation[]=railStationSeeds){
 const origin=lookupRailStation(from,stations),destination=lookupRailStation(to,stations);
 const value=/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+"T00:00:00Z"):NaN;
 const today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(!origin||!destination||origin.code===destination.code||!Number.isFinite(value)||value<today||value>today+399*DAY||
  new Date(value).toISOString().slice(0,10)!==date||!Number.isInteger(people)||people<1||people>8)return null;
 const key=origin.code+":"+destination.code;
 const route=Object.hasOwn(links,key)?links[key]:null;
 const partner=route?"/go/transport/search?"+new URLSearchParams({mode:"train",from:route[0],to:route[1],date,people:String(people)}):null;
 const isCoast=key==="CSMT:MAO"||key==="MAO:CSMT";
 return {from:railStationLabel(origin),to:railStationLabel(destination),date,people,partner,official:{
  name:"Indian Railways · IRCTC",href:irctc,
  stations:[railStationLabel(origin),railStationLabel(destination)] as const,
  timetable:isCoast?konkan:null,
 }};
}

/** Exact aliases from the already reviewed station pairs, not guessed slugs. */
export function railPartnerStationPair(from:string,to:string):readonly [string,string]|null{
 const normalize=(s:string)=>s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
 for(const [pair,names] of Object.entries(links)){
  if(normalize(from)===normalize(names[0])&&normalize(to)===normalize(names[1])){
   const [a,b]=pair.split(":");return ["IN-"+a,"IN-"+b];
  }
 }
 return null;
}
