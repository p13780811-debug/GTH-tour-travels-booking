import {attractionsDatabase,attractionRows} from "./osm-d1";
import "server-only";
import {cache} from "react";
import {unstable_cache} from "next/cache";
import {createTravelPublicClient} from "@/lib/supabase/travel-public-client";
import {createPublicReadShield} from "@/lib/supabase/public-read-shield";
import {OSM_SEO_CACHE_SECONDS,osmSourceId,validOsmPlace,type OsmPlace} from "./osm-place";
export const OSM_PLACE_FIELDS="source_id,name,category,region_scope,city,country_code,country_name,source_url,source_license,latitude,longitude,updated_at,wikidata_qid";
function client(){const db=createTravelPublicClient();if(!db)throw Error("Mapped place source unavailable");return db;}
const placeShield=createPublicReadShield({deadlineMs:2500});
const relatedShield=createPublicReadShield({deadlineMs:2500});
const loadPlace=async(sourceId:string):Promise<OsmPlace|null>=>{
 const binding=attractionsDatabase()
 if(binding){
  const [row]=await attractionRows(binding,{},1,0,sourceId)
  if(!row)return null
  if(!validOsmPlace(row)||row.source_id!==sourceId)throw Error("Malformed mapped place")
  return row
 }
 try{return await placeShield.run(async signal=>{
  const {data,error}=await client().from("gth_osm_attractions").select(OSM_PLACE_FIELDS)
   .eq("source_id",sourceId).eq("is_public",true).eq("is_community_directory",true)
   .abortSignal(signal).maybeSingle();
  if(error)throw Error("Mapped place source unavailable");
  if(data===null)return null;
  const row=data as OsmPlace|null;
  if(!validOsmPlace(row)||row.source_id!==sourceId)throw Error("Malformed mapped place");
  return row;
 });}catch{throw Error("Mapped place source temporarily unavailable");}
};
const readPlace=unstable_cache(loadPlace,["gth-osm-place-v1"],{revalidate:OSM_SEO_CACHE_SECONDS,tags:["gth-osm-place-seo"]});
// Cloudflare: reuse only completed validated public snapshots; avoid background ISR I/O.
const snapshots=new Map<string,{item:OsmPlace;at:number}>();
async function workerPlace(id:string){
 const old=snapshots.get(id),now=Date.now();
 if(old&&now-old.at<3600000)return old.item;
 try{const item=await loadPlace(id);if(!item){snapshots.delete(id);return null;}
  if(snapshots.size>=256&&!snapshots.has(id)){const first=snapshots.keys().next().value;if(first!==undefined)snapshots.delete(first);}
  snapshots.set(id,{item,at:Date.now()});return item;
 }catch(error){if(old&&now-old.at<86400000)return old.item;throw error;}
}
/** Metadata + body share one read; invalid IDs never reach the database. */
export const getOsmPlace=cache(async(slug:string)=>{
 if(process.env.GTH_OSM_PLACE_PAGES_ENABLED==="false")return null;
 const id=osmSourceId(slug);return id?(process.env.GTH_CLOUDFLARE_INGRESS==="1"?workerPlace(id):readPlace(id)):null;
});
/** One six-row read per country/day, shared by every place there. No per-place geospatial scan. */
export const relatedOsmPlaces=unstable_cache(async(country:string):Promise<OsmPlace[]>=>{
 if(!/^[A-Z]{2}$/.test(country))return [];
 const binding=attractionsDatabase()
 if(binding)return (await attractionRows(binding,{country},6)).filter(validOsmPlace)
 try{return await relatedShield.run(async signal=>{
  const {data,error}=await client().from("gth_osm_attractions").select(OSM_PLACE_FIELDS)
   .eq("is_public",true).eq("is_community_directory",true).eq("country_code",country)
   .order("source_id",{ascending:true}).limit(6).abortSignal(signal);
  if(error||!Array.isArray(data)||data.length>6||data.some(row=>!row||typeof row!=="object"))throw Error("Related mapped places unavailable");
  return (data as OsmPlace[]).filter(validOsmPlace);
 });}catch{throw Error("Related mapped places unavailable");}
},["gth-osm-related-country-v1"],{revalidate:OSM_SEO_CACHE_SECONDS,tags:["gth-osm-place-seo"]});
