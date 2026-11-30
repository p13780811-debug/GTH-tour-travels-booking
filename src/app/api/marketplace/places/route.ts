import {createClient} from "@supabase/supabase-js";
import {searchWorldwideCities} from "@/lib/router/worldCitySearch";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const p=new URL(request.url).searchParams,term=p.get("q")||"";
 if(p.getAll("q").length!==1||[...p.keys()].some(k=>k!=="q")||term.length<2||term.length>70||! /^[\p{L}\p{M}\p{N} .,'’()-]+$/u.test(term))return Response.json([],{status:400});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return Response.json([],{status:503,headers:{"Cache-Control":"no-store"}});
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const rows=await searchWorldwideCities(db,term);
  return Response.json(rows.filter(row=>row.countryCode).slice(0,8).map(row=>({name:row.name,countryCode:row.countryCode})),{headers:{"Cache-Control":"public, max-age=60, s-maxage=300"}});
 }catch{return Response.json([],{status:503,headers:{"Cache-Control":"no-store"}});}
}
