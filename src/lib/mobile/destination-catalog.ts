import "server-only";
import {createTravelPublicClient} from "@/lib/supabase/travel-public-client";
import {unstable_cache} from "next/cache";
import {createPublicReadShield} from "@/lib/supabase/public-read-shield";
import {destinationCountrySuffix,resolveDestinationRow,resolveDestinationRowBatched} from "@/lib/destinations/country";
import {reviewedDestinationGuide} from "@/lib/destinations/editorial-guide";
import {storedDestinationHref} from "@/lib/destinations/country-identity";
import {destinationGeography} from "@/lib/destinations/geography";
import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import {destinations,destinationImageForSlug} from "@/data/destinations";
import type {MobileDiscoveryItem} from "./discovery";
import type {AppQuery,AppDetail,AppListing} from "./catalog";
const size=24;
const pageShield=createPublicReadShield({deadlineMs:3500});
const detailShield=createPublicReadShield({deadlineMs:5000});
const slugOk=(slug:unknown):slug is string=>typeof slug==="string"&&slug.length<=140&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
const nameOk=(value:unknown):value is string=>typeof value==="string"&&value.trim().length>=2&&value.trim().length<=120;
const esc=(value:string)=>value.replace(/[\\%_]/g,c=>"\\"+c);
function db(){const client=createTravelPublicClient();if(!client)throw Error("Public catalogue unavailable");return client;}
type Row={slug:string;name:string;country:string|null;country_code:string|null;description?:string|null};
function identity(row:Row){
 const geography=destinationGeography(row.slug,row.country);
 const countryCode=destinationCountryCode(geography.country,row.country_code);
 const editorial=destinations.find(d=>d.slug===row.slug);
 const sameCountry=editorial&&geography.country===destinationGeography(row.slug).country;
 return {country:geography.country,countryCode,image:editorial?(sameCountry?editorial.image_url:"/images/default-city.jpg"):destinationImageForSlug(row.slug.replace(new RegExp("-"+(countryCode||"ZZ").toLowerCase()+"$"),""))};
}
async function queryPage(page:number,q:string,country:string,destination:string,signal?:AbortSignal){
 return pageShield.run(async boundedSignal=>{
 let list=db().from("destinations").select("slug,name,country,country_code",{count:"exact"}).is("is_active",true);
 if(q)list=list.ilike("name","%"+esc(q)+"%");
 if(country)list=list.eq("country_code",country);
 if(destination&&slugOk(destination))list=list.eq("slug",destination);
 const {data,error,count}=await list.order("name").order("slug").range((page-1)*size,page*size-1).abortSignal(boundedSignal);
 if(error||!Array.isArray(data)||data.length>size||data.some(row=>!row||typeof row!=="object"||Array.isArray(row))||(count!==null&&count!==undefined&&(!Number.isSafeInteger(count)||count<0)))throw Error("Public destination lookup failed");
 return {rows:data as Row[],count:count??data.length};
 },signal);
}
const cachedPage=unstable_cache((page:number,q:string,country:string,destination:string)=>queryPage(page,q,country,destination),["gth-mobile-world-cities-v1"],{revalidate:600,tags:["public-destination-catalog"]});
export async function readMobileDestinations(query:AppQuery,signal?:AbortSignal):Promise<AppListing|null>{
 try{
  const {page,q,country,destination}=query;
  if(signal?.aborted)return null;
  const result=signal?await queryPage(page,q,country,destination,signal):await cachedPage(page,q,country,destination);
  const items=result.rows.flatMap((row):MobileDiscoveryItem[]=>{
   if(!slugOk(row.slug)||!nameOk(row.name))return [];
   const v=identity(row);
   const href="/app"+storedDestinationHref(row.slug,row.country);
   return [{id:row.slug,title:row.name.trim(),subtitle:v.country??"Destination directory",detail:"City guide & stays",href,image:v.image,countryCode:v.countryCode}];
  });
  return {items,total:result.count,page,size,error:null};
 }catch{return null;}
}
const cachedDetail=unstable_cache(async(id:string,country:string)=>{
 const row=await detailShield.run(async signal=>{
  const client=db();
  const lookup=()=>client.from("destinations").select("slug,name,country,country_code").is("is_active",true);
  // Fetch at most five rows in one round trip; five means overflow and fails closed.
  const match=country&&destinationCountrySuffix(id,country)?await resolveDestinationRowBatched<Row>(id,country,async(slugs,country)=>{
   const {data,error}=await lookup().in("slug",[...slugs]).eq("country",country).limit(5).abortSignal(signal);
   if(error)throw Error("Destination lookup failed");
   return data;
  }):await resolveDestinationRow<Row>(id,country,async(candidate,country,code)=>{
   let query=lookup().eq("slug",candidate);
   if(country)query=query.eq("country",country);
   if(code)query=query.eq("country_code",code);
   const {data,error}=await query.limit(2).abortSignal(signal);
   if(error)throw Error("Destination lookup failed");
   return data;
  });
  if(match.status==="found"&&!nameOk(match.row.name))throw Error("Destination lookup failed");
  return match;
 });
 return row;
},["gth-mobile-world-city-identity-v5"],{revalidate:3600,tags:["public-destination-catalog"]});
export async function readMobileDestinationDetail(id:string,country=""):Promise<{record:AppDetail|null;fallback:boolean}>{
 if(!slugOk(id))return {record:null,fallback:false};
 try{
  const match=await cachedDetail(id,country);
  if(match.status==="missing"&&country&&reviewedDestinationGuide(id,country))return {record:null,fallback:true};
  if(match.status!=="found")return {record:null,fallback:match.status==="missing"&&!country};
  const row=match.row;
  if(!nameOk(row.name))return {record:null,fallback:false};
  const v=identity(row),city=row.name.trim();
  const hotel="/app/hotels?"+new URLSearchParams({view:"booking",city,...(v.countryCode?{country:v.countryCode}:{})});
  return {record:{title:city,subtitle:v.country??"Destination directory",summary:"Explore local travel options and confirm dates and availability with the selected provider.",kind:"destination",image:v.image,countryCode:v.countryCode,facts:[["Destination",city],["Country",row.country||"Not recorded in source"]],source:null,website:null,fullSite:storedDestinationHref(id,row.country),identityHref:"/app"+storedDestinationHref(id,row.country),related:hotel},fallback:false};
 }catch{return {record:null,fallback:!country||Boolean(reviewedDestinationGuide(id,country))};}
}
