import {registryDatabase,searchD1,recordsBySlug} from "./registry-d1";
import {createAnonymousPublicClient} from "@/lib/supabase/public-client";
import {createPublicReadShield,PublicReadShieldError} from "@/lib/supabase/public-read-shield";
import {unstable_cache} from "next/cache";
import {validPropertySlug} from "./property-seo";
import {parseRegistryFilters,registryCompareSlugs,registryDistrictAliases,registryProjectSearch,validMahaReraId,REGISTRY_PAGE_SIZE,type RegistryFilters} from "./registry-search";
export type RegistryRecord={id?:number;slug:string;title:string;rera_id:string;developer:string|null;builder_name:string|null;city:string|null;district:string|null;completion_date:string|null;registration_date:string|null;official_source_url:string|null;ingestion_source:string|null;last_verified_at:string|null;status:string|null};
type RegistryFailureCategory="timeout"|"upstream_timeout"|"http_error"|"malformed_response"|"configuration"|"network_or_runtime"|"cache_or_runtime"|"invalid_filters"|"circuit_open";
type RegistryFailureDiag={category:RegistryFailureCategory;status:number|null};
class RegistryReadFailure extends Error {
 constructor(readonly diagnostic:RegistryFailureDiag){super("registry_public_query_failed");this.name="RegistryReadFailure";}
}
const safeStatus=(status:unknown):number|null=>typeof status==="number"&&Number.isInteger(status)&&status>=100&&status<=599?status:null;
function registryQuery(){
 const db=createAnonymousPublicClient();
 if(!db)throw new RegistryReadFailure({category:"configuration",status:null});
 return db.from("properties")
  .select("slug,title,rera_id,developer,builder_name,city,district,completion_date,registration_date,official_source_url,status,source_type,ingestion_source,last_verified_at,id")
  .ilike("state","Maharashtra").in("source_type",["registry","rera"]).ilike("ingestion_source","%maharera%").not("rera_id","is",null);
}
const valid=(row:RegistryRecord)=>validPropertySlug(row.slug)&&typeof row.title==="string"&&row.title.trim().length>=3&&validMahaReraId(row.rera_id)&&row.status!=="archived";
/** Short retries share one deadline. An expired request never starts a second database read. */
const registryShield=createPublicReadShield({deadlineMs:5000});
const comparisonShield=createPublicReadShield({deadlineMs:3000});
async function publicRead(build:()=>ReturnType<typeof registryQuery>,deadline=5000){
 const guard=deadline===3000?comparisonShield:registryShield;
 let diagnostic:RegistryFailureDiag|undefined;
 try{return await guard.run(async signal=>{
 try{
 let last:RegistryFailureDiag={category:"network_or_runtime",status:null};
 for(let attempt=0;attempt<2&&!signal.aborted;attempt++){
  try{
   const {data,error,status}=await build().abortSignal(signal);
   const upstream=safeStatus(status);
   if(signal.aborted)throw new RegistryReadFailure({category:"timeout",status:upstream});
   if(error||!Array.isArray(data)||data.some(row=>!row||typeof row!=="object"||Array.isArray(row))){
    const timeout=!!error&&(["57014","PGRST000","PGRST001","PGRST002","PGRST003"].includes(error.code||"")||/timeout|aborted/i.test(error.message||""));
    const network=!!error&&/fetch failed|network/i.test(error.message||"");
    last={category:timeout?"upstream_timeout":upstream!==null&&(upstream<200||upstream>=300)?"http_error":error?"network_or_runtime":"malformed_response",status:upstream};
    if(attempt===0&&(timeout||network))continue;
    throw new RegistryReadFailure(last);
   }
   return data as RegistryRecord[];
  }catch(cause){
   if(cause instanceof RegistryReadFailure)throw cause;
   if(signal.aborted)throw new RegistryReadFailure({category:"timeout",status:last.status});
   last={category:"network_or_runtime",status:null};
   if(attempt===0&&cause instanceof Error&&/abort|timeout|network/i.test(cause.message))continue;
   throw new RegistryReadFailure(last);
  }
 }
 throw new RegistryReadFailure(signal.aborted?{category:"timeout",status:last.status}:last);
 }catch(cause){if(cause instanceof RegistryReadFailure)diagnostic=cause.diagnostic;throw cause;}
 });}catch(cause){throw new RegistryReadFailure(diagnostic??{category:cause instanceof PublicReadShieldError&&cause.category==="circuit_open"?"circuit_open":cause instanceof PublicReadShieldError&&cause.category==="deadline"?"timeout":"network_or_runtime",status:null});}
}
async function readRegistryUncached(f:RegistryFilters){
 const data=await publicRead(()=>{
  let request=registryQuery();
  const project=registryProjectSearch(f.q);
  if(project.exactId)request=request.eq("rera_id",project.exactId);
  const developer=f.developer?`developer.ilike.%${f.developer}%,builder_name.ilike.%${f.developer}%`:"";
  const district=registryDistrictAliases(f.district);
  const groups=[project.or,developer,district.map(d=>`district.ilike.${d}`).join(",")].filter(Boolean);
  if(groups.length)request=request.or(groups.length===1?groups[0]:`and(${groups.map(g=>`or(${g})`).join(",")})`);
  if(f.district&&!district.length)request=request.ilike("district",`%${f.district}%`);
  if(f.year)request=request.gte("completion_date",`${f.year}-01-01`).lt("completion_date",`${Number(f.year)+1}-01-01`);
  if(f.sort!=="name")request=request.order(f.sort==="registered_newest"?"registration_date":"completion_date",{ascending:f.sort==="completion_earliest",nullsFirst:false});
  // Keep the original slug order for the default directory and a stable tiebreaker.
  return request.order("slug",{ascending:true}).range((f.page-1)*REGISTRY_PAGE_SIZE,f.page*REGISTRY_PAGE_SIZE-1);
 });
 return {rows:data.filter(valid),hasNext:data.length===REGISTRY_PAGE_SIZE};
}
const cachedRegistry=unstable_cache(readRegistryUncached,["gth-public-maharera-registry-v4"],{revalidate:300,tags:["gth-public-maharera-registry"]});
export async function readRegistryRecords(f:RegistryFilters):Promise<{rows:RegistryRecord[];hasNext:boolean;error:boolean;diagnostic?:RegistryFailureDiag}>{
 const parsed=parseRegistryFilters({...f,page:String(f.page)});
 if(!parsed.ok)return {rows:[],error:true,hasNext:false,diagnostic:{category:"invalid_filters",status:null}};
 try{
  const db=registryDatabase()
  if(db){
   const data=await searchD1(db,parsed.filters)
   return {rows:data.filter(valid),hasNext:data.length===REGISTRY_PAGE_SIZE,error:false}
  }
  return {...await cachedRegistry(parsed.filters),error:false};}catch(cause){return {rows:[],error:true,hasNext:false,diagnostic:cause instanceof RegistryReadFailure?cause.diagnostic:{category:"cache_or_runtime",status:null}};}
}
const cachedComparison=unstable_cache(async(slugs:string[])=>{
 const rows=(await publicRead(()=>registryQuery().in("slug",slugs).limit(3),3000)).filter(valid);
 return slugs.flatMap(slug=>rows.find(row=>row.slug===slug)||[]);
},["gth-public-registry-comparison-v2"],{revalidate:300,tags:["gth-public-maharera-registry"]});
export async function readRegistryComparison(slugs:readonly string[]):Promise<{rows:RegistryRecord[];error:boolean}>{
 if(!registryCompareSlugs(slugs.join(",")))return {rows:[],error:true};
 try{
  const db=registryDatabase()
  if(db){
   const rows=(await recordsBySlug(db,slugs)).filter(valid)
   return {rows:slugs.flatMap(slug=>rows.find(r=>r.slug===slug)||[]),error:false}
  }
  return {rows:await cachedComparison([...slugs]),error:false};}catch{return {rows:[],error:true};}
}

export async function readRegistryDetail(slug:string){
 if(!validPropertySlug(slug))return null
 const db=registryDatabase()
 if(db){
  const match=(await recordsBySlug(db,[slug])).find(row=>row.slug===slug && valid(row))
  if(match)return match
 }
 const rows=await publicRead(()=>{
  const client=createAnonymousPublicClient()
  if(!client)throw new RegistryReadFailure({category:"configuration",status:null})
  const query=client.from("properties")
   .select("slug,title,rera_id,developer,builder_name,city,district,completion_date,registration_date,official_source_url,status,source_type,ingestion_source,last_verified_at,id")
   .eq("slug",slug).ilike("state","Maharashtra")
   .or("and(source_type.in.(registry,rera),ingestion_source.ilike.%maharera%),and(source_type.in.(manual,rera),ingestion_source.is.null)")
   .limit(1)
  return db?query.is("ingestion_source",null):query
 })
 return rows.find(row=>row.slug===slug && valid(row))??null
}
