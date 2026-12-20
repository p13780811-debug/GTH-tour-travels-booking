import {officialMahaReraUrl} from "@/app/real-estate/registry/explorer-presentation"
import {readInfraPulse} from "@/lib/intelligence/infraPulse"
import {storePublicEdgeCache} from "@/lib/security/public-edge-cache"
import { readRegistryRecords } from "@/lib/real-estate/registry-reader"
import { parseRegistryFilters } from "@/lib/real-estate/registry-search"

/** Same anonymous reader and success-only cache as the directory. No private columns. */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  if ([...params.keys()].some(key => key !== "q") || params.getAll("q").length > 1) {
    return Response.json({error:"Use one project or locality search."},{status:400,headers:{"Cache-Control":"no-store"}})
  }
  const parsed = parseRegistryFilters({q:params.get("q") || ""})
  if (!parsed.ok) return Response.json({error:parsed.error},{status:400,headers:{"Cache-Control":"no-store"}})
  const started=Date.now()
  const result = await readRegistryRecords(parsed.filters)
  if (result.error) {
    const category=result.diagnostic?.category??"cache_or_runtime"
    const status=result.diagnostic?.status??"none"
    const id=crypto.randomUUID()
    const diag=`op=registry_next_query;outcome=${category};elapsed_ms=${Math.max(0,Date.now()-started)};status=${status};id=${id}`
    return Response.json({error:"Registry data service is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-GTH-Upstream-Diag":diag}})
  }
  const pulses=await readInfraPulse(result.rows.slice(0,6).map(row=>Number(row.id)))
  const items = result.rows.slice(0,6).map(({project_verified,featured_until,id,slug,title,rera_id,developer,builder_name,city,district,completion_date,last_verified_at,official_source_url}) => ({project_verified,featured_until,id,completion_date,last_verified_at,official_source_url:officialMahaReraUrl(official_source_url) || undefined,infraPulse:pulses[Number(id)],slug,title,rera_id,developer:developer || builder_name,city:city || district}))
  const response=Response.json({items},{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})
  const expiresAt=Math.min(Infinity,...items.flatMap(item=>item.featured_until?[Date.parse(item.featured_until)]:[]),...Object.values(pulses).flatMap(pulse=>pulse.notices.map(notice=>Date.parse(notice.deadline))))
  return storePublicEdgeCache(req,response,expiresAt)
}
