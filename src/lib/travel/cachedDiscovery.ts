import "server-only";
import {unstable_cache} from "next/cache";
import {sourceProgress} from "@/lib/travel/osmAttractions";
import {listMappedCities} from "@/lib/travel/mappedCities";

// These anonymous, source-backed directory summaries are shared across
// Attractions, Guides and Destinations. Cache successful reads for 24 hours
// to avoid re-aggregating 160k+ OSM records on every visitor navigation.
// A provider failure throws: no fabricated totals and no cached error-as-zero.
const nextSourceProgress=unstable_cache(
  async()=>sourceProgress(),
  ["gth-osm-country-progress-24h-v2"],
  {revalidate:86400,tags:["gth-osm-discovery"]}
);
const nextHomepageCities=unstable_cache(
  async()=>listMappedCities({pageSize:48}),
  ["gth-osm-top-city-index-24h-v2"],
  {revalidate:86400,tags:["gth-osm-discovery"]}
);

// OpenNext's default incremental cache is not a persistent production store.
// Use the source helpers' regional cache directly on Workers; no background ISR.
export const cachedSourceProgress=()=>process.env.GTH_CLOUDFLARE_INGRESS==="1"?sourceProgress():nextSourceProgress();
export const cachedHomepageCities=()=>process.env.GTH_CLOUDFLARE_INGRESS==="1"?listMappedCities({pageSize:48}):nextHomepageCities();

/** A hard navigation budget, even when the remote PostgREST network promise never settles.
 * Reject rather than cache fabricated empty records; callers render editorial-only fallbacks.
 * The underlying Supabase queries also have AbortSignal timeouts.
 */
export async function withDiscoveryDeadline<T>(work:Promise<T>,ms=6_500):Promise<T>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    return await Promise.race([work,new Promise<never>((_resolve,reject)=>{
      timer=setTimeout(()=>reject(new Error("public_discovery_timeout")),ms);
    })]);
  }finally{if(timer)clearTimeout(timer)}
}
