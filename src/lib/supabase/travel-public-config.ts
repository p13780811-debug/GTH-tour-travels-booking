/** Public catalogue routing only. No private credentials or automatic failover. */
export type TravelPublicEnv = {
 NEXT_PUBLIC_SUPABASE_URL?:string;
 NEXT_PUBLIC_SUPABASE_ANON_KEY?:string;
 NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED?:string;
 NEXT_PUBLIC_TRAVEL_SUPABASE_URL?:string;
 NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY?:string;
};
export function travelPublicConfig(env:TravelPublicEnv) {
 if(env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED!=="true") {
  if(env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED&&env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED!=="false")throw Error("Invalid travel database mode");
  return {url:env.NEXT_PUBLIC_SUPABASE_URL,key:env.NEXT_PUBLIC_SUPABASE_ANON_KEY};
 }
 const url=env.NEXT_PUBLIC_TRAVEL_SUPABASE_URL,key=env.NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY;
 try {
  if(!url||!key)throw Error();
  const parsed=new URL(url);
  if(parsed.protocol!=="https:"||!/^([a-z0-9]+)\.supabase\.co$/.test(parsed.hostname)||parsed.username||parsed.password||parsed.port||parsed.pathname!=="/"||parsed.search||parsed.hash)throw Error();
  if(env.NEXT_PUBLIC_SUPABASE_URL&&new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin===parsed.origin)throw Error();
  if(!key.startsWith("sb_publishable_")){
   const parts=key.split(".");
   if(parts.length!==3)throw Error();
   const claims=JSON.parse(atob(parts[1].replace(/-/g,"+").replace(/_/g,"/")));
   if(claims.role!=="anon"||claims.ref&&claims.ref!==parsed.hostname.split(".")[0])throw Error();
  }
  return {url:parsed.origin,key};
 }catch{throw Error("Travel public database configuration unavailable");}
}
export function configuredTravelPublicDb(){
 return travelPublicConfig({
  NEXT_PUBLIC_SUPABASE_URL:process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED:process.env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED,
  NEXT_PUBLIC_TRAVEL_SUPABASE_URL:process.env.NEXT_PUBLIC_TRAVEL_SUPABASE_URL,
  NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY:process.env.NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY,
 });
}
