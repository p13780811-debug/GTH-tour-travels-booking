import "server-only";
import {cache} from "react";
import {unstable_cache} from "next/cache";
import {createTravelPublicClient} from "@/lib/supabase/travel-public-client";
import {createPublicReadShield} from "@/lib/supabase/public-read-shield";
import {countryCodeForDestinationName} from "@/lib/travel/osmCountryCodes";
import {MOBILITY_CITIES,mobilityCity,validMobilitySlug} from "./city";

const cityShield=createPublicReadShield({deadlineMs:2500});
const readCatalogCity=async (slug:string)=>cityShield.run(async signal=>{
  const supabase=createTravelPublicClient();
  if(!supabase)throw Error("Mobility catalog unavailable");
  const {data,error}=await supabase.from("destinations").select("slug,name,country,country_code")
    .eq("slug",slug).is("is_active",true).limit(1).abortSignal(signal).maybeSingle();
  if(error)throw Error("Mobility catalog unavailable");
  if(data===null)return null;
  if(!data||data.slug!==slug||typeof data.name!=="string")throw Error("Mobility catalog malformed");
  const city=mobilityCity({name:data.name,slug:data.slug,country:data.country,
    countryCode:data.country_code??countryCodeForDestinationName(data.country)});
  if(!city)throw Error("Mobility catalog malformed");
  return city;
});
const findCatalogCity=unstable_cache(readCatalogCity,["mobility-catalog-city-v1"],{revalidate:3600,tags:["public-destination-catalog"]});
// Only completed, validated public city records cross Worker request boundaries.
const snapshots=new Map<string,{city:NonNullable<ReturnType<typeof mobilityCity>>;at:number}>();
const FRESH=3600000,STALE=7*86400000,MAX=256;
async function recoverCity(slug:string){
 const snapshot=snapshots.get(slug),now=Date.now();
 if(snapshot&&now-snapshot.at<FRESH)return {city:snapshot.city,unavailable:false};
 try{
  // Avoid Next background ISR refresh on Cloudflare; await the bounded DB read.
  const city=await (process.env.GTH_CLOUDFLARE_INGRESS==="1"?readCatalogCity(slug):findCatalogCity(slug));
  if(!city){snapshots.delete(slug);return {city:null,unavailable:false};}
  if(snapshots.size>=MAX&&!snapshots.has(slug)){const oldest=snapshots.keys().next().value;if(oldest!==undefined)snapshots.delete(oldest);}
  snapshots.set(slug,{city,at:Date.now()});return {city,unavailable:false};
 }catch{return {city:snapshot&&now-snapshot.at<=STALE?snapshot.city:null,unavailable:true};}
}

export const getMobilityLookup=cache(async(slug:string)=>{
  if(!validMobilitySlug(slug))return {city:null,unavailable:false};
  const known=MOBILITY_CITIES.find(city=>city.slug===slug);
  return known?{city:known,unavailable:false}:await recoverCity(slug);
});
export async function getMobilityCity(slug:string){return (await getMobilityLookup(slug)).city;}
