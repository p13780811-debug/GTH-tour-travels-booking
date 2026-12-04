import "server-only";
import {headers} from "next/headers";
import {resolveHotelAudience} from "@/lib/travel/hotel-audience";
import {readMobileDestinations} from "./destination-catalog";
import {appCityPhoto} from "@/lib/media/appMedia";
import {areaDiscoveryPlaces,areaPlace,type AppPlace} from "./app-area";
import {UNKNOWN_APP_AREA,type AppArea} from "./app-area";

/** Reuse the existing canonical ingress contract. No IP API, GPS request,
 * database lookup, new cookie, security-header or Worker change. */
export async function appHomeAudience(query:Record<string,string|string[]|undefined>={}):Promise<AppArea>{
 const incoming=await headers(),safeHeaders=new Headers();
 // Current Cloudflare Worker strips spoofed headers and supplies cf-ip*. The
 // existing hotel resolver still accepts the older canonical hotel API names.
 for(const [name,canonical] of [["x-vercel-ip-country","cf-ipcountry"],["x-vercel-ip-city","cf-ipcity"]]){const value=incoming.get(canonical)||incoming.get(name);if(value)safeHeaders.set(name,value);}
 const url=new URL("https://gthproglobal.com/api/hotels/discovery");
 for(const name of ["country","city"]){
  if(query[name]!==undefined&&typeof query[name]!=="string")return {...UNKNOWN_APP_AREA};
  if(typeof query[name]==="string")url.searchParams.set(name,query[name]);
 }
 try{
  const area=resolveHotelAudience(new Request(url,{headers:safeHeaders}));
  return area.country?{country:area.country,city:area.city,source:area.explicit?"selected":"ingress"}:{...UNKNOWN_APP_AREA};
 }catch{return {...UNKNOWN_APP_AREA};}
}

/** Identical bounded country-page cache key to the existing destination app.
 * One 24-row snapshot; no scans, import jobs, joins or per-card DB calls. */
export async function appHomePlaces(area:AppArea):Promise<AppPlace[]>{
 if(!area.country)return areaDiscoveryPlaces(area).slice(0,3);
 const result=await readMobileDestinations({page:1,q:"",country:area.country,category:"",destination:""});
 const values:AppPlace[]=(result?.items||[]).filter(item=>item.countryCode===area.country).map(item=>({name:item.title,country:area.country,href:item.href,image:appCityPhoto(item.title,area.country),illustrative:false}));
 const current=areaPlace(area);
 if(current&&!values.some(item=>item.name.toLocaleLowerCase("en")===current.name.toLocaleLowerCase("en")))values.unshift(current);
 const fallback=areaDiscoveryPlaces(area).filter(item=>item.country===area.country);
 const seen=new Set<string>();
 return [...values,...fallback].filter(item=>{const key=item.country+":"+item.name.toLocaleLowerCase("en");if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>Number(b.name.toLocaleLowerCase("en")===area.city.toLocaleLowerCase("en"))-Number(a.name.toLocaleLowerCase("en")===area.city.toLocaleLowerCase("en"))).slice(0,3);
}
