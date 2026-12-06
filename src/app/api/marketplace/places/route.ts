import {configuredTravelPublicDb} from "@/lib/supabase/travel-public-config";
import {createClient} from "@supabase/supabase-js";
import {searchWorldwideCities} from "@/lib/router/worldCitySearch";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const p=new URL(request.url).searchParams,raw=p.get("q")||"",term=raw.normalize("NFKC").trim();
 const airport=p.get("kind")==="airport";
 if(p.getAll("q").length!==1||[...p.keys()].some(k=>!["q","kind"].includes(k)||p.getAll(k).length!==1)||(p.has("kind")&&!airport)||p.toString().length>480||raw.length>85||term.includes("..")||term.length<2||term.length>70||! /^[\p{L}\p{M}\p{N} .,'’()-]+$/u.test(term))return Response.json([],{status:400});
 if(airport){
  const token=process.env.TRAVELPAYOUTS_TOKEN||process.env.TRAVELPAYOUTS_API_TOKEN;
  if(!token)return Response.json([]);
  try{const target=new URL("https://autocomplete.travelpayouts.com/places2");target.searchParams.set("term",term);target.searchParams.set("locale","en");target.searchParams.append("types[]","airport");
   const response=await fetch(target,{headers:{"X-Access-Token":token},signal:AbortSignal.timeout(2500),cache:"no-store",redirect:"error"});
   if(!response.ok)return Response.json([],{headers:{"Cache-Control":"no-store"}});
   const reader=response.body?.getReader();if(!reader)return Response.json([]);let length=0;const chunks:Uint8Array[]=[];while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>262144){await reader.cancel();return Response.json([],{headers:{"Cache-Control":"no-store"}});}chunks.push(value);}const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}const rows:unknown=JSON.parse(new TextDecoder().decode(bytes));if(!Array.isArray(rows))return Response.json([]);
   return Response.json(rows.filter(x=>x&&typeof x.name==="string"&&x.name.length<=75&&/^[\p{L}\p{M}\p{N} .,’'()-]+$/u.test(x.name)&&/^[A-Z]{3}$/.test(x.code)&&/^[A-Z]{2}$/.test(x.country_code)).slice(0,8).map(x=>({name:x.name,countryCode:x.country_code,code:x.code})),{headers:{"Cache-Control":"public, max-age=60, s-maxage=300"}});
  }catch{return Response.json([]);}
 }
 const {url,key}=configuredTravelPublicDb();
 if(!url||!key)return Response.json([],{status:503,headers:{"Cache-Control":"no-store"}});
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const rows=await searchWorldwideCities(db,term);
  return Response.json(rows.filter(row=>row.countryCode).slice(0,8).map(row=>({name:row.name,countryCode:row.countryCode})),{headers:{"Cache-Control":"public, max-age=60, s-maxage=300"}});
 }catch{return Response.json([],{status:503,headers:{"Cache-Control":"no-store"}});}
}
