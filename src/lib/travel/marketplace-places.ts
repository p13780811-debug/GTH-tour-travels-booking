import {airportIndex} from "./nuiteeAirportIndex";
import {transportCityCountries} from "./transport-console-data";
export type MarketplacePlace={name:string;countryCode:string;code?:string;detail?:string};
export function localMarketplacePlaces(raw:string,airport:boolean):MarketplacePlace[]{
 const q=raw.normalize("NFKC").trim().toLocaleLowerCase("en");
 if(q.length<2||q.length>70)return [];
 if(airport)return airportIndex.filter(a=>a.code.toLowerCase().startsWith(q)||a.city.toLowerCase().startsWith(q)||a.name.toLowerCase().includes(q))
  .sort((a,b)=>Number(b.code.toLowerCase()===q)-Number(a.code.toLowerCase()===q))
  .slice(0,8).map(a=>({name:a.city,countryCode:a.countryCode,code:a.code,detail:a.name}));
 const unique=new Map<string,MarketplacePlace>();
 for(const a of airportIndex){if(a.city.toLowerCase().startsWith(q)||a.code.toLowerCase()===q)unique.set(a.countryCode+":"+a.city.toLowerCase(),{name:a.city,countryCode:a.countryCode});}
 for(const [city,countryCode] of Object.entries(transportCityCountries))if(city.startsWith(q)){
  const key=countryCode+":"+city;
  if(!unique.has(key))unique.set(key,{name:city.replace(/\b\p{L}/gu,c=>c.toUpperCase()),countryCode});
 }
 return [...unique.values()].slice(0,8);
}
export function mergeMarketplacePlaces(local:MarketplacePlace[],remote:unknown):MarketplacePlace[]{
 const result=new Map<string,MarketplacePlace>();
 for(const item of [...local,...(Array.isArray(remote)?remote:[])]){
  if(!item||typeof item.name!=="string"||!item.name.trim()||item.name.length>75||typeof item.countryCode!=="string"||!/^[A-Z]{2}$/.test(item.countryCode))continue;
  if(item.code!==undefined&&(typeof item.code!=="string"||!/^[A-Z]{3}$/.test(item.code)))continue;
  const key=item.code||item.countryCode+":"+item.name.toLocaleLowerCase("en");
  if(!result.has(key))result.set(key,{name:item.name,countryCode:item.countryCode,...(item.code?{code:item.code}:{}),...(typeof item.detail==="string"?{detail:item.detail.slice(0,120)}:{})});
 }
 return [...result.values()].slice(0,8);
}
