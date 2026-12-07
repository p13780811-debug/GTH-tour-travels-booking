import "server-only";
import {createClient} from "@supabase/supabase-js";
import {isOwnerPropertyId,validateDirectCheckout,type DirectCheckoutConfig} from "./owner-direct-checkout";
type OwnerProperty={id:string;name:string;city:string;country:string;category:string;config:DirectCheckoutConfig};
function reader(){
 const endpoint=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 return endpoint&&key?createClient(endpoint,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
}
const projection="hotel_id,checkout_url,arrival_param,departure_param,guests_param,hotels!inner(name,city,country_code,category)";
function toProperty(row:unknown):OwnerProperty|null{
 if(!row||typeof row!=="object")return null;
 const v=row as Record<string,unknown>,hotel=Array.isArray(v.hotels)?v.hotels[0]:v.hotels;
 const config=validateDirectCheckout(v);
 if(!isOwnerPropertyId(v.hotel_id)||!config||!hotel||typeof hotel!=="object")return null;
 const h=hotel as Record<string,unknown>;
 if(typeof h.name!=="string"||typeof h.city!=="string"||typeof h.country_code!=="string"||typeof h.category!=="string")return null;
 return {id:v.hotel_id,name:h.name,city:h.city,country:h.country_code,category:h.category,config};
}
export async function getOwnerDirectProperty(id:string):Promise<OwnerProperty|null>{
 if(!isOwnerPropertyId(id))return null;
 const db=reader();if(!db)return null;
 try{const {data,error}=await db.from("hotel_direct_booking_connections").select(projection).eq("hotel_id",id).eq("enabled",true).abortSignal(AbortSignal.timeout(2500)).maybeSingle();
 return error?null:toProperty(data);}catch{return null;}
}
export async function listOwnerDirectProperties():Promise<OwnerProperty[]>{
 const db=reader();if(!db)return [];
 try{const {data,error}=await db.from("hotel_direct_booking_connections").select(projection).eq("enabled",true).order("hotel_id").limit(100).abortSignal(AbortSignal.timeout(2500));
 return error?[]:(data??[]).map(toProperty).filter((p):p is OwnerProperty=>p!==null);}catch{return [];}
}
