import {database,read,type Database} from "../catalogue/database"
import {REGISTRY_PAGE_SIZE,registryDistrictAliases,registryLocalitySql,validMahaReraId,type RegistryFilters} from "./registry-search"
import type {RegistryRecord} from "./registry-reader"

export const registryDatabase=()=>database("GTH_MAHARERA")
const select=`SELECT slug,title,rera_id,developer,builder_name,city,district,completion_date,
 registration_date,NULL AS official_source_url,status,ingestion_source,last_verified_at
 FROM stage_registry WHERE source_type IN ('registry','rera')
 AND lower(trim(state))='maharashtra' AND ingestion_source LIKE '%maharera%'
 AND lower(trim(coalesce(status,''))) <> 'archived'`

export function recordsBySlug(db:Database,slugs:readonly string[]){
 if(!slugs.length||slugs.length>3)throw Error("Invalid record selection")
 return read<RegistryRecord>(db,select+" AND slug IN ("+slugs.map(()=>"?").join(",")+")",[...slugs])
}
export function searchD1(db:Database,f:RegistryFilters){
 const args:string[]=[],filters:string[]=[]
 function district(value:string){
  const aliases=registryDistrictAliases(value)
  if(aliases.length){
   args.push(...aliases)
   return "district COLLATE NOCASE IN ("+aliases.map(()=>"?").join(",")+")"
  }
  args.push("%"+value+"%")
  return "district LIKE ?"
 }
 if(f.q){
  const ref=f.q.toUpperCase()
  if(validMahaReraId(ref)){
   filters.push("rera_id = ?")
   args.push(ref)
  }else{
   const locality=registryLocalitySql(f.q,args)
   if(locality)filters.push(locality)
   else{
    const pattern="%"+f.q+"%"
    args.push(pattern,pattern,pattern)
    filters.push("(title LIKE ? OR rera_id LIKE ? OR city LIKE ? OR "+district(f.q)+")")
   }
  }
 }
 if(f.developer){
  filters.push("(developer LIKE ? OR builder_name LIKE ?)")
  args.push("%"+f.developer+"%","%"+f.developer+"%")
 }
 if(f.district)filters.push(district(f.district))
 if(f.year){
  filters.push("completion_date >= ? AND completion_date < ?")
  args.push(f.year+"-01-01",String(Number(f.year)+1)+"-01-01")
 }
 const order=f.sort==="registered_newest"?"registration_date DESC NULLS LAST,":f.sort==="completion_earliest"?"completion_date ASC NULLS LAST,":""
 return read<RegistryRecord>(db,select+filters.map(x=>" AND "+x).join("")+" ORDER BY "+order+"slug LIMIT ? OFFSET ?",
  [...args,REGISTRY_PAGE_SIZE,(f.page-1)*REGISTRY_PAGE_SIZE])
}
