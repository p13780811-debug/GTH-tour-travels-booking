import {railBookingChoices,railPartnerStationPair} from "./rail-booking-choices";
import {lookupRailStation,railStationSeeds,type RailStation} from "./rail-stations";
import {findBookawayRoute} from "./bookaway-routes";
import {transportCityCountries,transportRoutes} from "./transport-console-data";
import {terminalSearchHref,reviewedTerminalPair,transportTerminals} from "./transport-terminals";
import {tripDirectHref} from "./trip-direct-affiliate";
import {resolveHotelRoute} from "./hotel-routing";
export type GroundMode="train"|"bus"|"ferry";
export type GroundIntent={mode:GroundMode;from:string;to:string;date:string;people:string;fromTerminal?:string;toTerminal?:string;currency?:string;locale?:string};
export type GroundPlan={from:string;to:string;city:string;country:string;date:string;people:string;target:string|null;provider:"12go"|"bookaway"|"official-ferry"|"trip"|"irctc"|null;prefilled:boolean;official:boolean;shortNotice:boolean;note?:string};
const DAY=86400000;
const key=(s:string)=>s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const countries:Readonly<Record<string,string>>={...transportCityCountries,howrah:"IN",dubrovnik:"HR",split:"HR",krabi:"TH",mazgaon:"IN",mazagon:"IN","bhaucha dhakka":"IN","bhaucha dhakka ferry wharf":"IN","ferry wharf":"IN","ferry wharf mazgaon":"IN",mandwa:"IN","mandwa jetty":"IN",alibaug:"IN",alibag:"IN"};
const stationCities:Readonly<Record<string,string>>={CSMT:"Mumbai",MMCT:"Mumbai",BDTS:"Mumbai",LTT:"Mumbai",DR:"Mumbai",PNVL:"Panvel",HWH:"Howrah",SHM:"Kolkata",SDAH:"Kolkata",KOAA:"Kolkata",PUNE:"Pune",MAO:"Madgaon",THVM:"Thivim",NDLS:"New Delhi"};
const cityOf=(raw:string)=>{
 const m=raw.normalize("NFKC").trim().match(/^([\p{L}\p{M}\p{N} .’'-]{2,75})(?:,\s*([A-Za-z]{2}))?$/u);if(!m)return null;
 const name=m[1],k=key(name),requested=m[2]?.toUpperCase(),country=Object.hasOwn(countries,k)?countries[k]:requested;
 if(!country||requested&&requested!==country)return null;
 return {name,k,country};
};
const west=new Set(["mumbai","mazgaon","mazagon","bhaucha dhakka","bhaucha dhakka ferry wharf","ferry wharf","ferry wharf mazgaon"]);
const east=new Set(["mandwa","mandwa jetty","alibaug","alibag"]);
const alibaug=new Set(["alibaug","alibag"]);
// Source: https://www.m2mferries.com/travel-guide. This is an independent
// official operator, not a claim of affiliate tracking or date prefill.
const IRCTC="https://www.irctc.co.in/nget/train-search";

const M2M_BOOKING="https://www.m2mferries.com/";
const makeTarget=(mode:GroundMode,from:string,to:string,date:string,people:string)=>"/go/transport/search?"+new URLSearchParams({mode,from,to,date,people});
export function connectedGroundPlan(i:GroundIntent,now=new Date(),stations:readonly RailStation[]=railStationSeeds):GroundPlan|null{
 const {mode,from,to,date,people}=i;
 if(!["train","bus","ferry"].includes(mode)||typeof from!=="string"||typeof to!=="string"||from.length>80||to.length>80||! /^[1-8]$/.test(people)||! /^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const departure=Date.parse(date+"T00:00:00Z"),today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(!Number.isFinite(departure)||new Date(departure).toISOString().slice(0,10)!==date||departure<today||departure>today+399*DAY||key(from)===key(to))return null;
 const early=Date.parse(date+"T00:00:00+05:30")-now.getTime()<4*DAY;
 if(mode==="train"){
  if(i.fromTerminal||i.toTerminal)return null;
  const oldPair=railPartnerStationPair(from,to);
  const a=lookupRailStation(oldPair?.[0]??from,stations),b=lookupRailStation(oldPair?.[1]??to,stations);
  if(oldPair||from.startsWith("IN-")||to.startsWith("IN-")){
   if(!a||!b)return null;
   const choice=railBookingChoices({from:"IN-"+a.code,to:"IN-"+b.code,date,people:Number(people)},now,stations);if(!choice)return null;
   const target=early?IRCTC:choice.partner||IRCTC;
   return {from:choice.from,to:choice.to,city:Object.hasOwn(stationCities,b.code)?stationCities[b.code]:"",country:"IN",date,people,target,provider:target===IRCTC?"irctc":"12go",prefilled:target!==IRCTC,official:true,shortNotice:early};
  }
 }
 if(mode!=="train"&&!i.fromTerminal&&!i.toTerminal){
  const exact=reviewedTerminalPair(mode,from,to,date,Number(people),now);
  if(exact)return {from:exact.from.name,to:exact.to.name,city:exact.to.city,country:exact.to.country,date,people,target:exact.href,provider:"12go",prefilled:true,official:false,shortNotice:false};
 }
 const a=cityOf(from),b=cityOf(to);if(!a||!b||a.k===b.k&&a.country===b.country)return null;
 const india=mode==="train"&&a.country==="IN"&&b.country==="IN";
 const base={from:a.name,to:b.name,city:b.name,country:b.country,date,people,official:india,shortNotice:india&&early};
 if(mode==="ferry"&&a.country==="IN"&&b.country==="IN"&&((west.has(a.k)&&east.has(b.k))||(east.has(a.k)&&west.has(b.k)))){
  const forward=west.has(a.k);
  const expectedFrom=forward?"mumbai-ferry-wharf":"mandwa-jetty",expectedTo=forward?"mandwa-jetty":"mumbai-ferry-wharf";
  if(i.fromTerminal&&i.fromTerminal!==expectedFrom||i.toTerminal&&i.toTerminal!==expectedTo)return {...base,target:null,provider:null,prefilled:false,note:"Selected boarding terminals do not match this crossing."};
  return {...base,city:forward?(alibaug.has(b.k)?"Alibaug":"Mandwa"):"Mumbai",from:forward?"Bhaucha Dhakka, Mumbai":"Mandwa Jetty",to:forward?"Mandwa Jetty":"Bhaucha Dhakka, Mumbai",target:M2M_BOOKING,provider:"official-ferry",prefilled:false,note:"M2M operates this ferry crossing. Select direction, date and passengers on its booking site."+((alibaug.has(a.k)||alibaug.has(b.k))?" Alibaug town requires a separate connection to or from Mandwa Jetty.":"")};
 }
 if(i.fromTerminal||i.toTerminal){
  if(mode==="train")return null;
  const exact=i.fromTerminal&&i.toTerminal?terminalSearchHref({mode,fromCity:from,toCity:to,fromTerminal:i.fromTerminal,toTerminal:i.toTerminal,date,people:Number(people)},now):null;
  const start=transportTerminals(mode,from).find(t=>t.id===i.fromTerminal),end=transportTerminals(mode,to).find(t=>t.id===i.toTerminal);
  return {...base,from:start?.name??base.from,to:end?.name??base.to,target:exact||null,provider:exact?"12go":null,prefilled:!!exact,note:exact?undefined:"No verified booking link for the selected terminal pair. Do not substitute a city or another mode."};
 }
 const reviewed=Object.hasOwn(countries,a.k)&&Object.hasOwn(countries,b.k);
 const book=reviewed?findBookawayRoute(mode,a.name,b.name):undefined;
 const twelve=reviewed?transportRoutes.find(v=>v.mode===mode&&key(v.from)===a.k&&key(v.to)===b.k&&new URL(v.source).origin==="https://12go.asia"):undefined;
 let target:string|null=null,provider:GroundPlan["provider"]=null;
 if(twelve&&!(india&&early)){target=makeTarget(mode,twelve.from,twelve.to,date,people);provider="12go";}
 else if(book){target="/go/transport/bookaway?"+new URLSearchParams({mode,from:book.from,to:book.to,date,people});provider="bookaway";}
 if(india&&early)return {...base,target:IRCTC,provider:"irctc",prefilled:false};
 if(!target){if(india){target=IRCTC;provider="irctc";}else if(mode==="train"){const tripTarget=tripDirectHref("trains");if(tripTarget){target=tripTarget;provider="trip";}}}
 return {...base,target,provider,prefilled:provider==="12go"};
}
/** A different mode always requires a separate, explicit click. Never infer a pier. */
export function groundAlternatives(intent:GroundIntent,now=new Date()){
 const original=connectedGroundPlan(intent,now);
 if(!original||original.target||intent.fromTerminal||intent.toTerminal)return [];
 const choices: {mode:GroundMode;target:string;prefilled:boolean;official:boolean}[]=[];
 for(const mode of ["train","bus","ferry"] as const){
  if(mode===intent.mode)continue;
  const option=connectedGroundPlan({...intent,mode},now);
  if(!option?.target||option.provider==="trip")continue;
  choices.push({mode,target:option.target,prefilled:option.prefilled,official:option.provider==="irctc"||option.provider==="official-ferry"});
 }
 return choices;
}

export function groundHotelHref(city:string,country:string,date:string,people:string,currency?:string,now=new Date()):string|null{
 if(!/^[\p{L}\p{M}\p{N} .’'-]{2,80}$/u.test(city)||! /^[A-Z]{2}$/.test(country)||! /^[1-8]$/.test(people)||! /^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const start=Date.parse(date+"T00:00:00Z");if(!Number.isFinite(start)||new Date(start).toISOString().slice(0,10)!==date)return null;
 const checkout=new Date(start+DAY).toISOString().slice(0,10);
 const route=resolveHotelRoute({destination:city,countryCode:country,checkIn:date,checkOut:checkout,adults:people,rooms:1,currency},now);
 if(route.status==="invalid")return null;
 if(route.status==="ready")return route.url;
 return "/hotels?"+new URLSearchParams({view:"booking",city,country,checkin:date,checkout,adults:people,...(currency&&/^[A-Z]{3}$/.test(currency)?{currency}:{})})+"#hotel-booking-experience";
}
export function readGroundIntent(p:URLSearchParams):GroundIntent|null{
 const allowed=["mode","from","to","date","people","fromTerminal","toTerminal","currency","locale"];
 if(p.toString().length>1200||[...p.keys()].some(k=>!allowed.includes(k)||p.getAll(k).length!==1))return null;
 const mode=p.get("mode"),from=p.get("from"),to=p.get("to"),date=p.get("date"),people=p.get("people");
 if((mode!=="train"&&mode!=="bus"&&mode!=="ferry")||!from||!to||!date||!people)return null;
 const currency=p.get("currency")||undefined,locale=p.get("locale")||undefined;
 if(currency&&!/^[A-Z]{3}$/.test(currency)||locale&&!/^[a-z]{2}(?:-[A-Z]{2})?$/.test(locale))return null;
 return {mode,from,to,date,people,fromTerminal:p.get("fromTerminal")||undefined,toTerminal:p.get("toTerminal")||undefined,currency,locale};
}
export function retainedGroundHref(i:GroundIntent|null):string{
 if(!i)return "/transport?view=marketplace&search=invalid";
 const q=new URLSearchParams({view:"marketplace",search:"unsupported",mode:i.mode});
 for(const [k,v] of Object.entries(i)){
  if(k==="mode"||!v)continue;
  if(k==="from"||k==="to"){if(/^[\p{L}\p{M}\p{N} .,’'()-]{2,80}$/u.test(v))q.set(k,v);}
  else if(k==="date"&&/^\d{4}-\d{2}-\d{2}$/.test(v)||k==="people"&&/^[1-8]$/.test(v)||/Terminal$/.test(k)&&/^[a-z0-9-]{1,60}$/.test(v)||k==="currency"&&/^[A-Z]{3}$/.test(v)||k==="locale"&&/^[a-z]{2}(?:-[A-Z]{2})?$/.test(v))q.set(k,v);
 }
 return "/transport?"+q+"#journey-search";
}

/** Explicit legacy 12Go entry: preserve its already-reviewed Thai train
 * contract, while every other ground journey uses the mode-aware planner.
 * The automatic marketplace still selects its independent Bookaway route. */
export async function resolveModeAwareLegacyTransport(requestUrl:string,legacyResolve:(url:string,fetcher?:typeof fetch)=>Promise<string>,fetcher?:typeof fetch){
 const url=new URL(requestUrl),mode=url.searchParams.get("mode");
 if(mode!=="train"&&mode!=="bus"&&mode!=="ferry")return legacyResolve(requestUrl,fetcher);
 const input=readGroundIntent(url.searchParams),plan=input?connectedGroundPlan(input):null;
 if(input&&plan&&input.mode==="train"&&key(input.from)==="bangkok"&&key(input.to)==="chiang mai"&&!input.fromTerminal&&!input.toTerminal&&!input.currency&&!input.locale){
  return legacyResolve(requestUrl,fetcher);
 }
 return new URL(plan?.target??retainedGroundHref(input),url).href;
}
