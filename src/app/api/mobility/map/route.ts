import {unstable_cache} from "next/cache";
import {createClient} from "@supabase/supabase-js";
import {getMobilityLookup} from "@/lib/mobility/catalog";
import type {MobilityCity} from "@/lib/mobility/city";
import {mobilityOverpassQuery,parseMobilityMap,reviewedMapCentre,validatedMumbaiSnapshot} from "@/lib/mobility/osm";

import mumbaiSnapshot from "@/lib/mobility/mumbai-osm-snapshot.json";

const OVERPASS=["https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter"] as const;
const cacheHeaders={"Cache-Control":"public, max-age=0, s-maxage=21600, stale-while-revalidate=3600"};
const readMapData=async(city:MobilityCity)=>{
  const query=mobilityOverpassQuery(city);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!query||!url||!key)throw new Error("Mobility map unavailable");
  const db=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
  // A single short deadline covers reservation, all mirrors and body parsing.
  const signal=AbortSignal.timeout(2800);
  for(const endpoint of OVERPASS){
    if(signal.aborted)break;
    try{
      const {data:allowed,error}=await db.rpc("mobility_reserve_map_read").abortSignal(signal);
      if(signal.aborted||error||allowed!==true)break;
      const response=await fetch(endpoint,{method:"POST",body:new URLSearchParams({data:query}),
        headers:{"User-Agent":"GTH PRO Global Mobility (https://www.gthproglobal.com/about)"},
        signal,cache:"no-store"});
      if(!response.ok){
        console.warn("Mobility map provider status",new URL(endpoint).hostname,response.status);
        continue;
      }
      if(Number(response.headers.get("content-length")||0)>1500000){await response.body?.cancel();continue;}
      const raw=await response.text();if(signal.aborted||raw.length>1500000)continue;
      const body=JSON.parse(raw);if(!body||typeof body!=="object")continue;
      const parsed=parseMobilityMap(body,!!reviewedMapCentre(city));
      if(parsed)return {state:"available",...parsed,source:"overpass"} as const;
      // A valid empty/ambiguous result means trying an equivalent mirror would not help.
      if(!body.remark)break;
      console.warn("Mobility map provider returned a partial snapshot",new URL(endpoint).hostname);
    }catch{
      console.warn("Mobility map provider timed out or was unreachable",new URL(endpoint).hostname);
    }
  }
  // Never store provider errors as successful six-hour map snapshots.
  throw new Error("Mobility map unavailable");
};
const mapData=unstable_cache(readMapData,["mobility-osm-city-v4"],{revalidate:21600});
const snapshots=new Map<string,{value:Awaited<ReturnType<typeof readMapData>>;at:number}>();
async function readWorkerMap(city:MobilityCity){
 const key=city.countryCode+":"+city.slug,old=snapshots.get(key),now=Date.now();
 if(old&&now-old.at<21600000)return {value:old.value,stale:false};
 try{const value=await readMapData(city);if(snapshots.size>=16&&!snapshots.has(key)){const oldest=snapshots.keys().next().value;if(oldest!==undefined)snapshots.delete(oldest);}
 snapshots.set(key,{value,at:Date.now()});return {value,stale:false};}
 catch(error){if(old&&now-old.at<86400000)return {value:old.value,stale:true};throw error;}
}

export async function GET(request:Request){
  try{
    const params=new URL(request.url).searchParams;
    const slug=params.get("city")??"";
    const {city,unavailable}=await getMobilityLookup(slug);
    if(!city&&unavailable)return Response.json({state:"unavailable"},{headers:{"Cache-Control":"no-store"}});
    if(!city||city.slug!==slug)return Response.json({state:"unknown"},{status:404,headers:{"Cache-Control":"no-store"}});
    // Prefer the dated local extract for Mumbai to avoid repeated upstream timeouts.
    // After its freshness window expires the existing live lookup remains available.
    const snapshot=validatedMumbaiSnapshot(mumbaiSnapshot,city);
    if(snapshot&&params.get("refresh")!=="1")return Response.json({state:"available",...snapshot},{headers:cacheHeaders});
    try{
      if(process.env.GTH_CLOUDFLARE_INGRESS==="1"){
        const {value,stale}=await readWorkerMap(city);
        return Response.json(stale?{...value,stale:true}:value,{headers:stale?{"Cache-Control":"no-store"}:cacheHeaders});
      }
      const result=await mapData(city);
      return Response.json(result,{headers:cacheHeaders});
    }catch(error){
      if(snapshot)return Response.json({state:"available",...snapshot},{headers:{"Cache-Control":"no-store"}});
      throw error;
    }
  }catch{return Response.json({state:"unavailable"},{headers:{"Cache-Control":"no-store"}});}
}
