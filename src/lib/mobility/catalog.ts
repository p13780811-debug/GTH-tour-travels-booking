import "server-only";
import {cache} from "react";
import {unstable_cache} from "next/cache";
import {createClient} from "@supabase/supabase-js";
import {countryCodeForDestinationName} from "@/lib/travel/osmCountryCodes";
import {MOBILITY_CITIES,mobilityCity,validMobilitySlug} from "./city";

const readCatalogCity=async (slug:string)=>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)throw Error("Mobility catalog unavailable");
  const supabase=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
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
