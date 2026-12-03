import {buildPackagePlan,type PackageDraft,type PackagePlan} from "@/lib/travel/package-planner";
import {hotelWhiteLabelUrl} from "@/lib/travel/hotel-whitelabel";
import {haversineKm,venueLocations} from "@/lib/travel/stadium-concierge";
import type {HotelProfile} from "@/lib/travel/nuitee-free-hotels";
import type {AppArea} from "./app-area";
import {parseConnectedTrip} from "@/lib/travel/connected-trip";
import {resolveHotelRoute} from "@/lib/travel/hotel-routing";

import {packageContextAirport} from "@/lib/travel/package-planner";
import type {MissionContext} from "./mission-context";
export type {MissionContext,MissionPurpose} from "./mission-context";
export function areaAirport(area:AppArea){return packageContextAirport(area.city,area.country);}
export type MissionDates=Pick<PackageDraft,"origin"|"start"|"end"|"adults"|"rooms">;
export function buildMission(goal:MissionContext,dates:MissionDates,currency:string,destination=goal.airport,now=new Date()){
 if(!dates.origin){
  const parsed=parseConnectedTrip({tripCountry:goal.country,tripCity:goal.city,tripStart:dates.start,tripEnd:dates.end,tripAdults:dates.adults,tripRooms:dates.rooms,tripCurrency:currency},[goal.country],now);
  if(!parsed.ok)return parsed;
  const trip=parsed.trip,nights=(Date.parse(trip.end+"T00:00:00Z")-Date.parse(trip.start+"T00:00:00Z"))/86400000;
  if(!trip.start||!trip.end||!Number.isInteger(nights)||nights<1||nights>90||trip.adults*trip.rooms>20)return {ok:false as const,error:"Choose 1–90 nights and up to 20 hotel guests."};
  const occupancies=Array.from({length:trip.rooms},()=>({adults:trip.adults,children:[]}));
  const route=resolveHotelRoute({destination:goal.city,countryCode:goal.country,checkIn:trip.start,checkOut:trip.end,occupancies,currency:trip.currency},now);
  if(route.status==="invalid")return {ok:false as const,error:"Choose a valid stay."};
  const href=route.status==="ready"?route.url:"/app/hotels?"+new URLSearchParams({city:goal.city,country:goal.country,checkin:trip.start,checkout:trip.end,adults:String(trip.adults*trip.rooms),rooms:String(trip.rooms),currency:trip.currency});
  const plan:PackagePlan={trip,nights,city:goal.city,image:"/images/app/hero-hotels-960.webp",legs:[{id:"hotel",href,detail:nights+" nights",action:"Check rooms",note:"Confirm the room and total with the provider."},{id:"transfer",href:"/app/services/transfers",detail:goal.city,action:"Plan transfer",note:"Choose pickup and destination."}]};
  return {ok:true as const,plan};
 }
 const result=buildPackagePlan({...dates,destination,currency,experience:true,transfer:true},now);
 if(result.ok&&(result.plan.trip.country!==goal.country||result.plan.city.normalize("NFKC").toLocaleLowerCase("en")!==goal.city.normalize("NFKC").toLocaleLowerCase("en")))return {ok:false as const,error:"Choose an airport in this mission's exact city and country."};
 return result;
}
export type MissionHotel={profile:HotelProfile;distanceKm:number|null};
/** Only same-city supplier content is eligible. No country-wide fallback is
 * called nearby, and the closest returned preview is not the entire inventory. */
export function missionHotels(raw:unknown,goal:MissionContext):{items:MissionHotel[];stale:boolean}|null{
 if(!raw||typeof raw!=="object")return null;
 const data=raw as Record<string,unknown>,scope=data.scope as Record<string,unknown>|undefined;
 if(data.available!==true||scope?.country!==goal.country||scope?.city!==goal.city||!Array.isArray(data.nearby)||!Array.isArray(data.items))return null;
 const point=goal.venue?venueLocations[goal.venue]:null,seen=new Set<string>();
 const items=[...data.nearby,...data.items].slice(0,48).flatMap((value):MissionHotel[]=>{
  if(!value||typeof value!=="object")return [];
  const p=value as HotelProfile;
  if(typeof p.id!=="string"||!/^[A-Za-z0-9_-]{1,100}$/.test(p.id)||seen.has(p.id)||typeof p.name!=="string"||!p.name.trim()||p.name.length>160||typeof p.city!=="string"||p.city.normalize("NFKC").trim().toLocaleLowerCase("en")!==goal.city.toLocaleLowerCase("en")||p.country!==goal.country)return [];
  seen.add(p.id);
  const coordinates=typeof p.latitude==="number"&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&typeof p.longitude==="number"&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180;
  const measured=point&&coordinates?haversineKm(point,{lat:p.latitude!,lng:p.longitude!}):null;
  const distanceKm=measured!==null&&measured<=100?measured:null;
  const profile:HotelProfile={id:p.id,name:p.name.trim(),city:goal.city,country:goal.country,address:typeof p.address==="string"?p.address.slice(0,240):"",image:null,latitude:coordinates?p.latitude:null,longitude:coordinates?p.longitude:null,stars:Number.isInteger(p.stars)&&p.stars!>=1&&p.stars!<=5?p.stars:null};
  if(typeof p.image==="string"&&p.image.length<=2048)try{const url=new URL(p.image);if(url.protocol==="https:"&&!url.username&&!url.password&&!url.port)profile.image=url.href;}catch{}
  return [{profile,distanceKm}];
 }).sort((a,b)=>(a.distanceKm??Infinity)-(b.distanceKm??Infinity));
 return {items:items.slice(0,24),stale:data.stale===true||data.partial===true};
}
export function missionHotelHref(hotel:HotelProfile,plan:PackagePlan):string{
 return hotelWhiteLabelUrl({hotelId:hotel.id,checkin:plan.trip.start,checkout:plan.trip.end,currency:plan.trip.currency,occupancies:Array.from({length:plan.trip.rooms},()=>({adults:plan.trip.adults,children:[]}))});
}
