import {destinations,destinationImageForSlug} from "@/data/destinations";
import {destinationGeography} from "@/lib/destinations/geography";
import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import {stadiums} from "@/lib/travel/stadiums";
import {venueVisual} from "@/lib/destinations/visual-media";
import {appCityImage} from "./city-media";

export type AppArea={country:string;city:string;source:"ingress"|"selected"|"unknown"};
export type AppPlace={name:string;country:string;image:string;href:string;illustrative:boolean};
export const UNKNOWN_APP_AREA:AppArea={country:"",city:"",source:"unknown"};
const key=(value:string)=>value.normalize("NFKC").trim().toLocaleLowerCase("en");
export function cleanAppArea(country:string,city:string,source:AppArea["source"]):AppArea|null{
 const code=country.trim().toUpperCase(),name=city.normalize("NFKC").trim().replace(/\s+/g," ");
 if(!/^[A-Z]{2}$/.test(code)||["XX","ZZ"].includes(code)||name&&!/^[\p{L}\p{M} .'-]{2,80}$/u.test(name))return null;
 return {country:code,city:name,source};
}
export function appAreaParams(area:AppArea){const params=new URLSearchParams();if(area.country)params.set("country",area.country);if(area.country&&area.city)params.set("city",area.city);return params;}
export function localVenue(area:AppArea){return area.city&&area.country?stadiums.find(venue=>venue.countryCode===area.country&&key(venue.city)===key(area.city)):undefined;}

export function areaPlace(area:AppArea):AppPlace|null{
 if(!area.city||!area.country)return null;
 const curated=destinations.find(place=>key(place.name)===key(area.city)&&destinationCountryCode(destinationGeography(place.slug).country)===area.country);
 if(curated)return {name:curated.name,country:area.country,image:appCityImage(curated.image_url),href:"/app/destinations/"+curated.slug,illustrative:false};
 const slug=key(area.city).replace(/\s+/g,"-"),photo=destinationImageForSlug(slug);
 const matched=destinationCountryCode(destinationGeography(slug).country)===area.country&&photo!=="/images/default-city.jpg";
 const venue=localVenue(area);
 return {name:area.city,country:area.country,image:matched?appCityImage(photo):venue?venueVisual(venue.slug):"/images/app/hero-destinations-960.webp",href:"/app/destinations?"+new URLSearchParams({q:area.city,country:area.country}),illustrative:!matched};
}
/** Local city first, then its country. Overseas cities stay labelled as global
 * ideas; a missing city never becomes a guessed capital or a fixed stadium. */
export function areaDiscoveryPlaces(area:AppArea):AppPlace[]{
 const all:AppPlace[]=destinations.map(place=>({name:place.name,country:destinationCountryCode(destinationGeography(place.slug).country)||"",image:appCityImage(place.image_url),href:"/app/destinations/"+place.slug,illustrative:false}));
 const current=areaPlace(area);if(current&&!all.some(place=>place.country===current.country&&key(place.name)===key(current.name)))all.unshift(current);
 const score=(place:AppPlace)=>place.country===area.country?(key(place.name)===key(area.city)?0:1):2;
 return all.sort((a,b)=>score(a)-score(b)).slice(0,6);
}
