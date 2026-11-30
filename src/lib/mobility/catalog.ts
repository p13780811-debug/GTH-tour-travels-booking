import "server-only";
import {cache} from "react";
import {unstable_cache} from "next/cache";
import {supabase} from "@/lib/supabase";
import {countryCodeForDestinationName} from "@/lib/travel/osmCountryCodes";
import {MOBILITY_CITIES,mobilityCity,validMobilitySlug} from "./city";

const readCatalogCity=async (slug:string)=>{
  const {data,error}=await supabase.from("destinations").select("slug,name,country,country_code")
    .eq("slug",slug).is("is_active",true).limit(1).abortSignal(AbortSignal.timeout(2500)).maybeSingle();
  if(error)throw new Error("Mobility catalog unavailable");
  if(!data)return null;
  return mobilityCity({name:data.name,slug:data.slug,country:data.country,
    countryCode:data.country_code??countryCodeForDestinationName(data.country)});
};
const findCatalogCity=unstable_cache(readCatalogCity,["mobility-catalog-city-v1"],{revalidate:3600,tags:["public-destination-catalog"]});
// Only completed, validated public city records cross Worker request boundaries.
const snapshots=new Map<string,{city:NonNullable<ReturnType<typeof mobilityCity>>;at:number}>();
const FRESH=3600000,STALE=7*86400000,MAX=256;
async function recoverCity(slug:string){
 const snapshot=snapshots.get(slug),now=Date.now();
 if(snapshot&&now-snapshot.at<FRESH)return snapshot.city;
 try{
  // Avoid Next background ISR refresh on Cloudflare; await the bounded DB read.
  const city=await (process.env.GTH_CLOUDFLARE_INGRESS==="1"?readCatalogCity(slug):findCatalogCity(slug));
  if(!city){snapshots.delete(slug);return null;}
  if(snapshots.size>=MAX&&!snapshots.has(slug)){const oldest=snapshots.keys().next().value;if(oldest!==undefined)snapshots.delete(oldest);}
  snapshots.set(slug,{city,at:Date.now()});return city;
 }catch{return snapshot&&now-snapshot.at<=STALE?snapshot.city:null;}
}

export const getMobilityCity=cache(async(slug:string)=>{
  if(!validMobilitySlug(slug))return null;
  return MOBILITY_CITIES.find(city=>city.slug===slug)??await recoverCity(slug);
});
