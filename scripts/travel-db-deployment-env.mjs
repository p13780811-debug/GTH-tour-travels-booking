import {travelPublicConfig} from "../src/lib/supabase/travel-public-config.ts";
export const TRAVEL_DB_ENV_NAMES=["NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED","NEXT_PUBLIC_TRAVEL_SUPABASE_URL","NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY"];
// Validate every supplied public key, even when the routing switch is disabled.
// Never output credential values or raw upstream responses.
export async function validateTravelDeployment(values,fetcher=fetch){
 const [flag,urlName,keyName]=TRAVEL_DB_ENV_NAMES;
 const mode=values[flag];
 if(mode!==undefined&&mode!=="true"&&mode!=="false")throw Error("Invalid Travel DB mode");
 const hasUrl=Boolean(values[urlName]),hasKey=Boolean(values[keyName]);
 if(hasUrl!==hasKey||mode==="true"&&!hasUrl)throw Error("Incomplete Travel DB configuration");
 if(!hasUrl)return;
 const cfg=travelPublicConfig({...values,[flag]:"true"});
 if(cfg.key===values.NEXT_PUBLIC_SUPABASE_ANON_KEY)throw Error("Travel and Core credentials must be distinct");
 if(mode!=="true")return;
 const headers={apikey:cfg.key,Accept:"application/json"};
 if(!cfg.key.startsWith("sb_publishable_"))headers.Authorization="Bearer "+cfg.key;
 const checks=[["destinations","id","is_active","is.true"],["gth_osm_attractions","source_id","is_public","is.true"],["gth_osm_attraction_city_counts","city"],["gth_osm_attraction_country_counts","country_code"],["gth_osm_attraction_sync_runs","run_id"]];
 for(const [table,column,filter,value] of checks){
  const endpoint=new URL("/rest/v1/"+table,cfg.url);
  endpoint.searchParams.set("select",column);
  endpoint.searchParams.set("limit","1");
  if(filter)endpoint.searchParams.set(filter,value);
  const r=await fetcher(endpoint,{headers,redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw Error("Travel DB anonymous preflight failed");
  const rows=await r.json();
  if(!Array.isArray(rows)||rows.length!==1||typeof rows[0]?.[column]!=="string"||!rows[0][column])throw Error("Travel DB expected records unavailable");
 }
}
