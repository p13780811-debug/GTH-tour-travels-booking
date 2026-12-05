import {transportCityCountries} from "./transport-console-data";

const DAY=86_400_000;
const irctc="https://www.irctc.co.in/nget";
const konkan="https://konkanrailway.com/sites/default/files/2026-06/Trains%20running%20on%20KR.pdf#page=2";
const stationAliases:Readonly<Record<string,{city:string;country:string}>>=Object.freeze({
 csmt:{city:"mumbai",country:"IN"},"mumbai csmt":{city:"mumbai",country:"IN"},
 mao:{city:"goa",country:"IN"},madgaon:{city:"goa",country:"IN"},margao:{city:"goa",country:"IN"},
});
const partnerRoutes:Readonly<Record<string,readonly [string,string]>>=Object.freeze({
 "mumbai:goa":["Mumbai","Goa"],"goa:mumbai":["Goa","Mumbai"],
 "mumbai:pune":["Mumbai","Pune"],"bangkok:chiang mai":["Bangkok","Chiang Mai"],
 "tokyo:kyoto":["Tokyo","Kyoto"],"seoul:busan":["Seoul","Busan"],
});
const indiaCoastStations:Readonly<Record<string,string>>=Object.freeze({mumbai:"Mumbai CSMT (CSMT)",goa:"Madgaon Junction (MAO)"});
const own=<T,>(obj:Readonly<Record<string,T>>,key:string)=>Object.hasOwn(obj,key)?obj[key]:undefined;

function parseRailPlace(raw:string){
 if(raw.length>80)return null;
 const normalized=raw.normalize("NFKC").trim().replace(/\s+/gu," ");
 const match=/^([\p{L}\p{M}\p{N} .’'-]{2,74})(?:,\s*([A-Za-z]{2}))?$/u.exec(normalized);
 if(!match||!/[\p{L}\p{N}]/u.test(match[1]))return null;
 const key=match[1].trim().toLocaleLowerCase("en"),hint=match[2]?.toUpperCase();
 const alias=own(stationAliases,key),country=alias?.country??own(transportCityCountries,key);
 if(country&&hint&&hint!==country)return null;
 return {label:normalized,city:alias?.city??key,country};
}
export function railBookingChoices({from,to,date,people}:{from:string;to:string;date:string;people:number},now=new Date()){
 const origin=parseRailPlace(from),destination=parseRailPlace(to);
 const value=/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+"T00:00:00Z"):NaN;
 const today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(!origin||!destination||origin.city===destination.city||!Number.isFinite(value)||value<today||value>today+399*DAY||
  new Date(value).toISOString().slice(0,10)!==date||!Number.isInteger(people)||people<1||people>8)return null;
 const key=origin.city+":"+destination.city;
 const knownPair=origin.country&&destination.country?own(partnerRoutes,key):undefined;
 const partner=knownPair?"/go/transport/reserve?"+new URLSearchParams({mode:"train",from:knownPair[0],to:knownPair[1],date,people:String(people)}):null;
 const isCoast=key==="mumbai:goa"||key==="goa:mumbai";
 const official=origin.country==="IN"&&destination.country==="IN"?{
  name:"Indian Railways · IRCTC",href:irctc,
  stations:isCoast?[indiaCoastStations[origin.city],indiaCoastStations[destination.city]]:null,
  timetable:isCoast?konkan:null,
 }:null;
 return {from:origin.label,to:destination.label,date,people,official,partner};
}
