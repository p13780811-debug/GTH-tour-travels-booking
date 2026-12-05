import { createClient } from "@supabase/supabase-js";
import type { TenderRequirements } from "@/lib/tender/eligibility";

export const TENDER_SECTORS = ["works", "goods", "services", "consultancy", "other"] as const;
export type TenderSector = typeof TENDER_SECTORS[number];
const PUBLIC_COLUMNS = "id,title,buyer,country_code,region,sector,summary,deadline_at,published_at,estimated_value,currency,source_name,source_reference,source_url,eligibility_requirements,requirements_verified,notice_channel";
const PAGE_SIZE = 12;
export const MAX_TENDER_PAGE = 100_000;
export type TenderNoticeChannel = "procurement_feed"|"company";

export type PublicTender = {
  id: string; title: string; buyer: string; country_code: string; region: string | null;
  sector: TenderSector; summary: string | null; deadline_at: string; published_at: string | null;
  estimated_value: number | null; currency: string | null; source_name: string;
  source_reference: string; source_url: string;
  notice_channel?: TenderNoticeChannel;
  eligibility_requirements: TenderRequirements; requirements_verified: boolean;
};
export type TenderFilters = { q: string; country: string; sector: string; closingBefore?: string; closingWithin?: "7"; sort?: "deadline"|"newest"; page: number; scope?: "local"|"world"; nearby?: string[]; channel?: TenderNoticeChannel };
export type TenderResult =
 | { ok: true; items: PublicTender[]; total: number; page: number; size: number; primaryCount?: number; nearbyCount?: number; countryRequired?: boolean; snapshotStale?: boolean; snapshotCheckedAt?: string }
 | { ok: false; status: number; error: string };

export function parseTenderFilters(params: URLSearchParams):
 | { ok: true; filters: TenderFilters }
 | { ok: false; error: string } {
  const q = (params.get("q") ?? "").trim();
  const country = (params.get("country") ?? "").trim().toUpperCase();
  const sector = (params.get("sector") ?? "").trim().toLowerCase();
  const closingBefore = (params.get("closingBefore") ?? "").trim();
  const scope = params.get("scope") ?? "local";
  const channel=params.get("channel")||undefined;
  if(channel!==undefined&&channel!=="procurement_feed"&&channel!=="company")return {ok:false,error:"Invalid notice type"};
  if (scope !== "local" && scope !== "world") return {ok:false,error:"Invalid search area"};
  const closingWithin=params.get("closingWithin") ?? "";
  if(closingWithin && closingWithin!=="7")return {ok:false,error:"Invalid closing soon filter"};
  const sort=params.get("sort")??"deadline";
  if(sort!=="deadline"&&sort!=="newest")return {ok:false,error:"Invalid sort order"};
  const rawPage = params.get("page") ?? "1";
  if (q.length > 100 || /[\u0000-\u001f]/.test(q)) return { ok: false, error: "Invalid search" };
  if (country && !/^[A-Z]{2}$/.test(country)) return { ok: false, error: "Country must be a two-letter ISO code" };
  if (sector && !TENDER_SECTORS.includes(sector as TenderSector)) return { ok: false, error: "Invalid sector" };
  if (closingBefore) {
    const parsed = new Date(closingBefore);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(closingBefore) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== closingBefore)
      return { ok: false, error: "Invalid closing date" };
  }
  if (!/^[1-9]\d{0,5}$/.test(rawPage) || Number(rawPage) > MAX_TENDER_PAGE)
    return { ok: false, error: "Invalid page" };
  return { ok: true, filters: { q, country, sector, closingBefore, closingWithin:closingWithin==="7"?"7":undefined, sort, page: Number(rawPage), scope, channel } };
}

export function safeTenderSource(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port ||
        u.hostname === "localhost" || u.hostname.endsWith(".localhost") ||
        /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname) || u.hostname.includes(":") ||
        !u.hostname.includes(".") ) return null;
    return u.toString();
  } catch { return null; }
}

function publicClient(signal?:AbortSignal) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input,init) => fetch(input,{...init,signal:AbortSignal.any([AbortSignal.timeout(5000),...(signal?[signal]:[]),...(init?.signal?[init.signal]:[])])}) }
  }) : null;
}

export async function searchPublicTenders(filters: TenderFilters,signal?:AbortSignal): Promise<TenderResult> {
  const db = publicClient(signal);
  if (!db) return {ok:false,status:503,error:"Tender catalog is not configured"};
  // Local mode requires either a user-selected ISO country or a Vercel-detected country.
  // No location does NOT mean 'show random global inventory'.
  if (filters.scope === "local" && !filters.country) {
    return {ok:true,items:[],total:0,page:filters.page,size:PAGE_SIZE,countryRequired:true};
  }
  try {
    const makeQuery = (head=false) => {
      let query = db.from("tenders").select(PUBLIC_COLUMNS,{count:"exact",head})
        .eq("status","published").eq("source_verified",true).eq("is_public",true)
        .gt("deadline_at",new Date().toISOString());
      if(filters.channel) query=query.eq("notice_channel",filters.channel);
      if(filters.sector) query=query.eq("sector",filters.sector);
      if(filters.closingBefore) query=query.lte("deadline_at",filters.closingBefore+"T23:59:59.999Z");
      if(filters.closingWithin==="7") query=query.lte("deadline_at",new Date(Date.now()+7*86400000).toISOString());
      if(filters.q){
        const escaped=filters.q.replace(/[\\%_]/g,(v)=>"\\"+v);
        query=query.ilike("title","%"+escaped+"%");
      }
      return query;
    };
    const offset=(filters.page-1)*PAGE_SIZE;
    const sorting=(q:ReturnType<typeof makeQuery>)=> filters.sort==="newest"
      ? q.order("imported_at",{ascending:false}).order("id",{ascending:true})
      : q.order("deadline_at",{ascending:true}).order("id",{ascending:true});
    // World search is an *explicit* user choice. Legacy callers without a
    // scope continue to work; the tender page/API always provide one.
    if(filters.scope==="world" || !filters.scope) {
      let query=makeQuery();
      if(filters.country) query=query.eq("country_code",filters.country);
      const {data,error,count}=await sorting(query).range(offset,offset+PAGE_SIZE-1);
      // PostgREST returns 416/PGRST103 for offsets beyond the last record.
      // A stale or manually entered page is an empty result, not a catalog outage.
      if(error?.code==="PGRST103"){
        let countQuery=makeQuery(true);
        if(filters.country)countQuery=countQuery.eq("country_code",filters.country);
        const totals=await countQuery;
        if(totals.error)throw totals.error;
        return {ok:true,items:[],total:totals.count??0,page:filters.page,size:PAGE_SIZE};
      }
      if(error||!Array.isArray(data)||data.length>PAGE_SIZE||data.some(row=>!row||typeof row!=="object")) throw Error("Tender source unavailable");
      return {ok:true,items:data as PublicTender[],total:count??0,page:filters.page,size:PAGE_SIZE};
    }
    const home=filters.country;
    const neighbours=(filters.nearby??[]).filter(c=>c!==home&&/^[A-Z]{2}$/.test(c)).slice(0,12);
    // Count each group first: after the home group is exhausted, sending its
    // global page offset to PostgREST would produce a 416 before nearby loads.
    // Both count and row queries retain exactly the same public/RLS filters.
    const [homeCountResult,nearCountResult]=await Promise.all([
      makeQuery(true).eq("country_code",home),
      neighbours.length?makeQuery(true).in("country_code",neighbours)
        :Promise.resolve({count:0,error:null})
    ]);
    if(homeCountResult.error)throw homeCountResult.error;
    if(nearCountResult.error) throw nearCountResult.error;
    const homeCount=homeCountResult.count??0;
    const nearCount=nearCountResult.count??0;
    let homeItems:PublicTender[]=[];
    if(offset<homeCount){
      const h=await sorting(makeQuery().eq("country_code",home))
        .range(offset,Math.min(homeCount-1,offset+PAGE_SIZE-1));
      if(h.error||!Array.isArray(h.data)||h.data.length>PAGE_SIZE||h.data.some(row=>!row||typeof row!=="object"))throw Error("Tender source unavailable");
      homeItems=h.data as PublicTender[];
    }
    const remaining=PAGE_SIZE-homeItems.length;
    const nearOffset=Math.max(0,offset-homeCount);
    let extra:PublicTender[]=[];
    if(remaining>0 && offset+homeItems.length>=homeCount && nearOffset<nearCount){
      const nearbyRows=await sorting(makeQuery().in("country_code",neighbours))
        .range(nearOffset,Math.min(nearCount-1,nearOffset+remaining-1));
      if(nearbyRows.error||!Array.isArray(nearbyRows.data)||nearbyRows.data.length>remaining||nearbyRows.data.some(row=>!row||typeof row!=="object"))throw Error("Tender source unavailable");
      extra=nearbyRows.data as PublicTender[];
    }
    return {ok:true,items:[...homeItems,...extra],total:homeCount+nearCount,
      primaryCount:homeCount,nearbyCount:nearCount,page:filters.page,size:PAGE_SIZE};
  } catch(error) {
    const code=error&&typeof error==="object"&&"code" in error&&
      typeof error.code==="string"&&/^[A-Z0-9]{1,12}$/.test(error.code)?error.code:"unreachable";
    console.warn("Tender catalogue read failed",code);
    return {ok:false,status:503,error:"Tender catalog unavailable"};
  }
}

export type TenderDiscoveryStats = {
  sectors: Record<TenderSector, number>;
  closingSoon7: number;
  latestImportedAt: string | null;
  checkedAt?: string;
};

/**
 * Public/RLS-scoped, live query-backed marketplace facets. These are true
 * approved ACTIVE notice counts in the selected geographic area; never demo
 * numbers, estimated totals or claimed real-time stream event counts.
 * A separate latest-imported timestamp is deliberately NOT called "last sync":
 * duplicate-only ingestion jobs do not update imported_at.
 */
export async function getTenderDiscoveryStats(filters: TenderFilters,signal?:AbortSignal): Promise<TenderDiscoveryStats | null> {
  const db=publicClient(signal);
  if(!db) return null;
  if(filters.scope==="local" && !filters.country) return null;
  const countries=filters.scope==="local"
    ? Array.from(new Set([filters.country,...(filters.nearby??[])]))
        .filter(c=>/^[A-Z]{2}$/.test(c)).slice(0,13)
    : filters.country?[filters.country]:[];
  const base = () => {
    let query=db.from("tenders")
      .select("id",{count:"exact",head:true})
      .eq("status","published").eq("source_verified",true).eq("is_public",true)
      .gt("deadline_at",new Date().toISOString());
    if(filters.channel) query=query.eq("notice_channel",filters.channel);
    if(countries.length) query=query.in("country_code",countries);
    return query;
  };
  try {
    const cutoff=new Date(Date.now()+7*86400000).toISOString();
    const sectorJobs=TENDER_SECTORS.map(sector=>base().eq("sector",sector));
    const newest=db.from("tenders").select("imported_at")
      .eq("status","published").eq("source_verified",true).eq("is_public",true)
      .gt("deadline_at",new Date().toISOString())
      .order("imported_at",{ascending:false}).limit(1);
    if(filters.channel) newest.eq("notice_channel",filters.channel);
    if(countries.length) newest.in("country_code",countries);
    const results=await Promise.all([
      ...sectorJobs,
      base().lte("deadline_at",cutoff),
      newest
    ]);
    if(results.some(r=>r.error)) return null;
    const sectors=Object.fromEntries(
      TENDER_SECTORS.map((sector,index)=>[sector,results[index].count??0])
    ) as Record<TenderSector,number>;
    const latest=results[results.length-1];
    const lastRow=Array.isArray(latest.data)?latest.data[0]:null;
    return {
      sectors,
      closingSoon7:results[TENDER_SECTORS.length].count??0,
      latestImportedAt:lastRow && "imported_at" in lastRow && typeof lastRow.imported_at==="string"?lastRow.imported_at:null
    };
  } catch {return null;}
}

type TenderDetailResult={ok:true;item:PublicTender|null}|{ok:false;status:number;error:string;retryableGateway?:true;retryableTransport?:true};
const detailUnavailable=(extra:{retryableGateway?:true;retryableTransport?:true}={}):TenderDetailResult=>({ok:false,status:503,error:"Tender catalog unavailable",...extra});
/** Cloudflare detail transport matches the proven bounded anonymous REST
 * contract. Avoid SDK initialization and Next fetch caching for this one
 * exact lookup. The public reader still owns the shared quota and retry. */
async function workerPublicTender(id:string,signal?:AbortSignal):Promise<TenderDetailResult>{
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 let endpoint:URL;
 const headers:Record<string,string>={Accept:"application/json"};
 try{
  const base=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||"");
  if(base.protocol!=="https:"||!/^([a-z0-9-]+)\.supabase\.co$/.test(base.hostname)||base.port||base.username||base.password||base.pathname!=="/"||base.search||base.hash||!key||key.length>4096)throw Error();
  if(!key.startsWith("sb_publishable_")){
   const parts=key.split(".");
   if(parts.length!==3)throw Error();
   const claims=JSON.parse(atob(parts[1].replace(/-/g,"+").replace(/_/g,"/")));
   if(claims.role!=="anon"||claims.ref&&claims.ref!==base.hostname.split(".")[0])throw Error();
   headers.Authorization="Bearer "+key;
  }
  headers.apikey=key;
  endpoint=new URL("/rest/v1/tenders",base);
  endpoint.search=new URLSearchParams({select:PUBLIC_COLUMNS,id:"eq."+id,status:"eq.published",source_verified:"eq.true",is_public:"eq.true",deadline_at:"gt."+new Date().toISOString(),limit:"1"}).toString();
 }catch{return detailUnavailable();}
 const deadline=AbortSignal.timeout(5000),wire=signal?AbortSignal.any([signal,deadline]):deadline;
 if(wire.aborted)return detailUnavailable();
 let response:Response;
 try{
  response=await fetch(endpoint,{method:"GET",headers,cache:"no-store",redirect:"manual",signal:wire});
 }catch{
  return detailUnavailable(wire.aborted?{}:{retryableTransport:true});
 }
 if(!response.ok){
  await response.body?.cancel().catch(()=>{});
  return detailUnavailable([502,503,504].includes(response.status)?{retryableGateway:true}:{});
 }
 if(!response.body||Number(response.headers.get("content-length"))>128000){
  await response.body?.cancel().catch(()=>{});
  return detailUnavailable();
 }
 try{
  const reader=response.body.getReader();
  const decoder=new TextDecoder();let text="",bytes=0;
  try{
   for(;;){
    const {done,value}=await reader.read();
    if(wire.aborted){await reader.cancel().catch(()=>{});return detailUnavailable();}
    if(done)break;
    bytes+=value.byteLength;
    if(bytes>128000){await reader.cancel().catch(()=>{});return detailUnavailable();}
    text+=decoder.decode(value,{stream:true});
   }
   text+=decoder.decode();
  }finally{reader.releaseLock();}
  const rows:unknown=JSON.parse(text);
  if(!Array.isArray(rows)||rows.length>1)return detailUnavailable();
  if(!rows.length)return {ok:true,item:null};
  const row=rows[0];
  if(!row||row.id!==id||typeof row.title!=="string"||typeof row.buyer!=="string"||typeof row.deadline_at!=="string"||!Number.isFinite(Date.parse(row.deadline_at)))return detailUnavailable();
  return {ok:true,item:Date.parse(row.deadline_at)>Date.now()?row as PublicTender:null};
 }catch{return detailUnavailable();}
}

export async function getPublicTender(id: string,signal?:AbortSignal):
 Promise<{ok:true;item:PublicTender|null}|{ok:false;status:number;error:string;retryableGateway?:true;retryableTransport?:true}> {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))
    return { ok: false, status: 400, error: "Invalid tender ID" };
  if(process.env.GTH_CLOUDFLARE_INGRESS==="1")return workerPublicTender(id.toLowerCase(),signal);
  const db = publicClient(signal);
  if (!db) return { ok: false, status: 503, error: "Tender catalog is not configured" };
  try {
    const { data, error, status } = await db.from("tenders").select(PUBLIC_COLUMNS)
      .eq("id", id).eq("status", "published").eq("source_verified", true).eq("is_public", true)
      .gt("deadline_at", new Date().toISOString()).maybeSingle();
    if (error) {
      // PostgREST JS represents a rejected fetch as status zero. Retry only
      // recognizable transport failures, not arbitrary provider errors.
      // No diagnostic from the remote response is returned or logged.
      const transient=status===0&&!signal?.aborted&&typeof error.message==="string"&&
        /^(?:TypeError:\s*(?:fetch failed|Failed to fetch|Load failed|NetworkError)|(?:NetworkError|TimeoutError|AbortError):|(?:fetch failed|connection reset|network request failed|network timeout|terminated)$)/i.test(error.message);
      return {ok:false,status:503,error:"Tender catalog unavailable",
        ...([502,503,504].includes(status)?{retryableGateway:true as const}:{}),
        ...(transient?{retryableTransport:true as const}:{})};
    }
    return {ok:true,item:data as PublicTender | null};
  } catch {return {ok:false,status:503,error:"Tender catalog unavailable"};}
}

/** One bounded anonymous/RLS read for a saved shortlist; never a full catalogue. */
export async function getPublicTenderBatch(ids:string[],signal?:AbortSignal):Promise<TenderResult>{
  if(!ids.length||ids.length>40||new Set(ids).size!==ids.length||ids.some(id=>!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)))
    return {ok:false,status:400,error:"Choose up to 40 valid tender references"};
  const db=publicClient(signal);if(!db)return {ok:false,status:503,error:"Tender catalog is not configured"};
  try{
    const {data,error}=await db.from("tenders").select(PUBLIC_COLUMNS)
      .in("id",ids).eq("status","published").eq("source_verified",true).eq("is_public",true)
      .gt("deadline_at",new Date().toISOString()).limit(40);
    if(error||!Array.isArray(data)||data.length>40||data.some(row=>!row||typeof row!=="object"))throw Error("Tender source unavailable");
    return {ok:true,items:data as PublicTender[],total:data.length,page:1,size:40};
  }catch{return {ok:false,status:503,error:"Tender catalog unavailable"};}
}
