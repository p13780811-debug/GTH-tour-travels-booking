import {createClient} from "@supabase/supabase-js";
import {configuredTravelPublicDb} from "./travel-public-config";
/** Separate anonymous client: never share Core Auth cookies or service credentials. */
export function createTravelPublicClient(){
 const {url,key}=configuredTravelPublicDb();
 if(!url||!key||key.startsWith("sb_secret_"))throw Error("Travel public database unavailable");
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
