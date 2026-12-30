import "server-only"
import {createAnonymousPublicClient} from "@/lib/supabase/public-client"
import {isRegistrySource} from "@/lib/real-estate/registry-source"

export async function publishedListings(slugs:string[]){
 if(!slugs.length)return []
 const db=createAnonymousPublicClient()
 if(!db)return null
 try{
  const {data,error}=await db.from("properties")
   .select("slug,source_type,rera_id,ingestion_source,property_inventory!inner(status)")
   .in("slug",slugs).eq("property_inventory.status","published").abortSignal(AbortSignal.timeout(4500))
  if(error||!data)return null
  return slugs.filter(slug=>data.some(row=>row.slug===slug && !isRegistrySource(row)))
 }catch{return null}
}
