import {database,read,type Database} from "../catalogue/database"
import type {CountryCount,DirectoryFilters} from "./osmAttractions"
import type {MappedCity,MappedCityFilters} from "./mappedCities"
import type {OsmPlace} from "./osm-place"

export const attractionsDatabase=()=>database("GTH_ATTRACTIONS")
const publicRows=" FROM stage_attractions WHERE is_public='1' AND is_community_directory='1'"
const fields="source_id,name,category,region_scope,city,country_code,country_name,source_url,source_license,CAST(latitude AS REAL) AS latitude,CAST(longitude AS REAL) AS longitude,updated_at,wikidata_qid"

export function attractionRows(db:Database,f:DirectoryFilters,limit:number,offset=0,exact?:string){
 const args:(string|number)[]=[]
 let sql="SELECT "+fields+publicRows
 for(const [column,value] of [["country_code",f.country],["region_scope",f.region],["category",f.category],["source_id",exact]] as const){
  if(value){sql+=" AND "+column+"=?";args.push(value)}
 }
 if(f.city){sql+=" AND city=? COLLATE NOCASE";args.push(f.city.trim())}
 if(f.q){sql+=" AND name LIKE ?";args.push("%"+f.q.trim()+"%")}
 if(f.after){sql+=" AND source_id>?";args.push(f.after)}
 return read<OsmPlace>(db,sql+" ORDER BY source_id LIMIT ? OFFSET ?",[...args,limit,offset])
}
export function attractionCountries(db:Database){
 return read<CountryCount>(db,"SELECT country_code,max(country_name) AS country_name,count(*) AS records,max(updated_at) AS last_source_write"+publicRows+
  " AND country_code IS NOT NULL GROUP BY country_code ORDER BY country_name LIMIT 300")
}
export async function attractionCities(db:Database,f:MappedCityFilters){
 const args:string[]=[]
 const page=f.page||1,pageSize=f.pageSize||36
 let where=" WHERE 1=1"
 if(f.country){where+=" AND country_code=?";args.push(f.country)}
 if(f.search){where+=" AND city LIKE ?";args.push("%"+f.search.trim()+"%")}
 const [summary]=await read<{total:number}>(db,"SELECT count(*) AS total FROM stage_cities"+where,args)
 const items=await read<MappedCity>(db,"SELECT country_code,country_name,city,records,last_source_write FROM stage_cities"+where+
  " ORDER BY records DESC,city,country_code LIMIT ? OFFSET ?",[...args,pageSize,(page-1)*pageSize])
 return {items,total:summary.total,page,pageSize}
}
