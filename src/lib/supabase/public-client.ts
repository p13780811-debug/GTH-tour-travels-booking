import "server-only";
import {createClient} from "@supabase/supabase-js";

/** Anonymous server reads must not share browser sessions or privileged clients. */
export function createAnonymousPublicClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key||key.startsWith("sb_secret_"))return null;
 if(key.split(".").length===3){
  try{
   const role=JSON.parse(atob(key.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).role;
   if(role!=="anon")return null;
  }catch{return null;}
 }
 try{return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});}catch{return null;}
}
