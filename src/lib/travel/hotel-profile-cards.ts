import {cityLabels} from "./hotel-geo-bounds";
import {hotelWhiteLabelUrl,parseHotelBookingSearch,hotelBookingParams,type HotelBookingSearch} from "./hotel-whitelabel";

export type HotelProfileCard={id:string;name:string;city:string;address:string;image:string|null;stars:number|null;hotelTypeId?:number;href:string};
const normalized=(value:string)=>value.normalize("NFKC").trim().replace(/\s+/gu," ").toLocaleLowerCase("en");
/** Accept only exact country/city supplier records, never substitute nearby or country-wide listings.
 * The existing booking validator owns dates, room occupancy and currency. */
export function buildHotelProfileCards(items:unknown,city:string,country:string,stay:HotelBookingSearch,now=new Date()):HotelProfileCard[]{
 if(!Array.isArray(items)||!city||! /^[A-Z]{2}$/.test(country))return [];
 const allowed=new Set(cityLabels(city).map(normalized)),seen=new Set<string>(),seenPhotos=new Set<string>();
 const clean=(value:unknown,max:number)=>typeof value==="string"?value.replace(/<[^>]*>/g,"").replace(/[\x00-\x1f\x7f]/g,"").trim().slice(0,max):"";
 const cards:HotelProfileCard[]=[];
 for(const raw of items.slice(0,24)){
  if(!raw||typeof raw!=="object")continue;
  const row=raw as Record<string,unknown>,id=row.id;
  if(typeof id!=="string"||!/^lp[0-9a-f]{5,32}$/.test(id)||seen.has(id)||row.country!==country||typeof row.city!=="string"||!allowed.has(normalized(row.city)))continue;
  const name=clean(row.name,160);if(name.length<3)continue;
  const verified=parseHotelBookingSearch(hotelBookingParams({...stay,placeId:undefined,hotelId:id}),now);if(!verified)continue;
  let image:string|null=null;
  if(typeof row.image==="string"&&row.image.length<=2048&&!/(?:placeholder|no[-_]?image|default[-_]?hotel)/i.test(row.image))try{const photo=new URL(row.image);if(photo.protocol==="https:"&&!photo.username&&!photo.password&&!photo.port&&photo.hostname.includes(".")&&!/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(photo.hostname))image=photo.href;}catch{}
  if(image){if(seenPhotos.has(image))image=null;else seenPhotos.add(image);}
  seen.add(id);cards.push({id,name,city:clean(row.city,100),address:clean(row.address,240),image,...(typeof row.hotelTypeId==="number"&&Number.isSafeInteger(row.hotelTypeId)&&row.hotelTypeId>0&&row.hotelTypeId<=10000?{hotelTypeId:row.hotelTypeId}:{}),stars:typeof row.stars==="number"&&Number.isInteger(row.stars)&&row.stars>=1&&row.stars<=5?row.stars:null,href:hotelWhiteLabelUrl(verified)});
 }
 return cards;
}
