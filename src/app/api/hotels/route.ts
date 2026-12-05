import {createTravelPublicClient} from "@/lib/supabase/travel-public-client";
import {createAnonymousPublicClient} from "@/lib/supabase/public-client";
import { NextResponse } from "next/server";
import { cleanString } from "@/lib/security/validators";
import { hotelPageWindow } from "@/lib/travel/hotel-page-window";
import { createPublicReadShield } from "@/lib/supabase/public-read-shield";
import { decodeHotelCursor,encodeHotelCursor,hotelKeysetFilter,combineHotelOrGroups,createHotelCountCache } from "@/lib/travel/hotel-read-pagination";
import {NON_PROPERTY_NAME_PATTERN,isDescriptiveHotelName} from "@/lib/travel/hotel-name-quality";
import {hotelSourceImageUrl} from "@/lib/travel/hotel-source-image";
import {cityLabels,hotelBounds,hotelLocationFilter,isInHotelBounds} from "@/lib/travel/hotel-geo-bounds";
import {safeVerifiedHotelAffiliateUrl,type HotelBookingMapping} from "@/lib/travel/hotel-booking-links";

const PAGE_SIZE = 24;
const hotelShield=createPublicReadShield({deadlineMs:4500});
const supplierCountCache=createHotelCountCache();
const catalogCountCache=createHotelCountCache();
const PARTNER_HOSTS = ["klook.com", "trip.com", "booking.com", "tp.media", "tpo.lv"];
const safeHeaders = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function safePartnerLink(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    return PARTNER_HOSTS.some((domain) => host === domain || host.endsWith("." + domain)) ? url.toString() : null;
  } catch {
    return null;
  }
}
function safeImage(value: unknown): string {
  return hotelSourceImageUrl(value) ?? "/placeholder.jpg";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawCity = searchParams.get("city");
  const destination = searchParams.get("destination");
  if (destination && !/^[a-z]+(?:-[a-z]+)*$/.test(destination)) return NextResponse.json({error:"Invalid destination"},{status:400,headers:safeHeaders});
  const rawName = searchParams.get("name");
  const rawCountry = searchParams.get("country");
  const detected = req.headers.get("x-vercel-ip-country") ?? "";
  const country = rawCountry ? rawCountry.trim().toUpperCase() : (!rawCity && !rawName && /^[A-Z]{2}$/.test(detected) ? detected : "");
  const category = searchParams.get("category") ?? "";
  const source = searchParams.get("source") ?? "all";
  const sort = searchParams.get("sort") ?? "name_asc";
  if (!["all","partner","directory"].includes(source) || !["name_asc","name_desc"].includes(sort))
    return NextResponse.json({error:"Invalid source or sort"},{status:400,headers:safeHeaders});
  if ((rawCountry && !/^[A-Z]{2}$/.test(rawCountry.toUpperCase())) ||
      (category && !["hotel","motel","hostel","guest_house","apartment","resort"].includes(category)))
    return NextResponse.json({error:"Invalid country or accommodation type"},{status:400,headers:safeHeaders});
  const city = rawCity ? cleanString(rawCity, {
    min: 2, max: 80, pattern: /^[\p{L}\p{M}\s.'-]+$/u,
  }) : null;
  const name = rawName ? cleanString(rawName, {
    min: 2, max: 80, pattern: /^[\p{L}\p{M}\p{N}\s.'&-]+$/u,
  }) : null;
  if ((rawCity && !city) || (rawName && !name))
    return NextResponse.json({ error: "Enter a valid hotel name or destination" }, { status: 400, headers: safeHeaders });
  const rawPage = searchParams.get("page") ?? "1";
  if (!/^[1-9][0-9]{0,2}$/.test(rawPage) || Number(rawPage) > 100) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400, headers: safeHeaders });
  }
  const page = Number(rawPage);
  const cursorRaw=searchParams.get("cursor");
  if(searchParams.getAll("cursor").length>1||cursorRaw!==null&&(!cursorRaw||cursorRaw.length>2400||page===1))return NextResponse.json({error:"Invalid cursor"},{status:400,headers:safeHeaders});
  const supabase=createAnonymousPublicClient();
  if (!supabase) {
    return NextResponse.json({ error: "Hotel listings are temporarily unavailable" }, { status: 503, headers: safeHeaders });
  }
  try {
    const deadline=AbortSignal.any([req.signal,AbortSignal.timeout(10000)]);
    // All operations are awaited; no shared pending requests or authenticated cache.
    const bounded=async<T extends {error:unknown}>(work:(signal:AbortSignal)=>PromiseLike<T>):Promise<T|null>=>{
      try{return await hotelShield.run(async signal=>{const result=await work(signal);if(result.error)throw Error("Hotel public source unavailable");return result;},deadline);}catch{return null;}
    };
    // Destination links resolve to the actual destination record; user-provided
    // strings cannot create public hotel data or change geography.
    let matchingCity = city;
    if (destination) {
      const placeResult=await bounded(signal=>createTravelPublicClient().from("destinations").select("name").eq("slug",destination).eq("is_active",true).abortSignal(signal).maybeSingle());
      if(!placeResult)return NextResponse.json({error:"Destination lookup unavailable"},{status:503,headers:safeHeaders});
      const knownName=placeResult.data?.name;
      if(typeof knownName!=="string"||!cleanString(knownName,{min:2,max:80,pattern:/^[\p{L}\p{M}\s.'-]+$/u}))
        return NextResponse.json({error:"Destination not found"},{status:404,headers:safeHeaders});
      matchingCity=knownName.trim();
    }
    // Name queries search globally (with optional city) instead of pretending
    // that a hotel brand is a city. Escaped percent/underscore are literals.
    const safeLike = (value: string) => "%" + value.replace(/[\\%_]/g, (c) => "\\" + c) + "%";
    const cityLike = matchingCity ? safeLike(matchingCity) : "";
    // OSM often supplies coordinates but not addr:city. Derive a temporary
    // proximity search from existing explicitly city-tagged properties.
    // Never write a guessed city into hotel_catalog.
    let nearCity = null as ReturnType<typeof hotelBounds>;
    let geoAvailable=true;
    if (matchingCity) {
      const labels=cityLabels(matchingCity);
      let seeds=supabase.from("hotel_catalog").select("latitude,longitude").eq("source","osm");
      if(labels.length===1)seeds=seeds.ilike("city",labels[0]);
      else seeds=seeds.or(labels.map(label=>"city.ilike."+label).join(","));
      const geo=await bounded(signal=>seeds.limit(100).abortSignal(signal));
      if(geo&&Array.isArray(geo.data))nearCity=hotelBounds(matchingCity,geo.data);
      else geoAvailable=false;
    }
    const nameLike = name ? safeLike(name) : "";
    const ascending = sort !== "name_desc";
    let supplierCountQuery = supabase.from("hotels").select("id", { count: "exact", head: true }).eq("is_public", true).eq("media_rights_verified", true).not("source_name","is",null);
    let catalogCountQuery = supabase.from("hotel_catalog").select("source_id", { count: "exact", head: true }).eq("source","osm").not("name","imatch",NON_PROPERTY_NAME_PATTERN);
    const catalogGroups:string[]=[];
    if (matchingCity) {
      supplierCountQuery = supplierCountQuery.ilike("city",cityLike);
      catalogGroups.push(hotelLocationFilter(cityLike,nearCity));
    }
    if (name) { supplierCountQuery = supplierCountQuery.ilike("name", nameLike); catalogCountQuery = catalogCountQuery.ilike("name", nameLike); }
    if (source === "partner") catalogCountQuery = catalogCountQuery.eq("source","__excluded__");
    if (source === "directory") supplierCountQuery = supplierCountQuery.eq("city","__excluded__");
    if (country) catalogGroups.push("country_code.eq."+country+",extract_country_hint.eq."+country);
    if(catalogGroups.length)catalogCountQuery=catalogCountQuery.or(combineHotelOrGroups(catalogGroups));
    if (category) catalogCountQuery = catalogCountQuery.eq("category",category);
    if (country) supplierCountQuery = supplierCountQuery.eq("country_code",country);
    if (category) supplierCountQuery = category === "hotel"
      ? supplierCountQuery.or("category.eq.hotel,category.is.null")
      : supplierCountQuery.eq("category",category);
    const scope=JSON.stringify([destination??"",matchingCity??"",name??"",country,category,source,sort,nearCity]);
    const cursor=cursorRaw?decodeHotelCursor(cursorRaw,scope,page):null;
    if(cursorRaw&&!geoAvailable)return NextResponse.json({error:"Hotel location source unavailable"},{status:503,headers:safeHeaders});
    if(cursorRaw&&!cursor)return NextResponse.json({error:"Invalid or expired cursor"},{status:400,headers:safeHeaders});
    const cacheable=geoAvailable&&!["cookie","authorization","cf-access-jwt-assertion"].some(h=>req.headers.has(h));
    const count=async(work:(signal:AbortSignal)=>PromiseLike<{count:number|null;error:unknown}>,cache:ReturnType<typeof createHotelCountCache>,excluded:boolean)=>{
      if(excluded)return {count:0,error:false};
      const cached=cacheable?cache.get(scope):undefined;
      if(cached!==undefined)return {count:cached,error:false};
      const result=await bounded(work);
      if(!result||!Number.isSafeInteger(result.count)||result.count===null||result.count<0)return {count:0,error:true};
      if(cacheable)cache.set(scope,result.count);
      return {count:result.count,error:false};
    };
    const [supplierCountResult,catalogCountResult]=await Promise.all([count(signal=>supplierCountQuery.abortSignal(signal),supplierCountCache,source==="directory"),count(signal=>catalogCountQuery.abortSignal(signal),catalogCountCache,source==="partner")]);
    const supplierCount=supplierCountResult.count;
    const catalogCount=catalogCountResult.count;
    if (supplierCountResult.error && catalogCountResult.error) {
      return NextResponse.json({ error: "Hotel listings are temporarily unavailable" }, { status: 502, headers: safeHeaders });
    }
    const firstWindow = hotelPageWindow(page, supplierCount, catalogCount, PAGE_SIZE);
    if(cursor&&(supplierCountResult.error||catalogCountResult.error))return NextResponse.json({error:"Hotel page source unavailable"},{status:503,headers:safeHeaders});
    let supplierFailed = Boolean(supplierCountResult.error);
    let supplierRows: Array<{ id: string | number; name: string; city: string; image_url: string | null; affiliate_link: string | null; category:string|null; country_code:string|null; source_name:string|null }> = [];
    if (cursor?.phase!=="catalog"&&(cursor||firstWindow.supplierTake > 0)&&!supplierFailed&&source!=="directory") {
      let supplierQuery = supabase.from("hotels")
        .select("id,name,city,image_url,affiliate_link,is_public,category,country_code,source_name")
        .eq("is_public", true).eq("media_rights_verified",true).not("source_name","is",null);
      if (matchingCity) supplierQuery = supplierQuery.ilike("city", cityLike);
      if (name) supplierQuery = supplierQuery.ilike("name", nameLike);
      if (country) supplierQuery=supplierQuery.eq("country_code",country);
      const supplierGroups:string[]=[];
      if(category==="hotel")supplierGroups.push("category.eq.hotel,category.is.null");
      else if(category)supplierQuery=supplierQuery.eq("category",category);
      if(cursor?.phase==="supplier")supplierGroups.push(hotelKeysetFilter(cursor,"id",ascending));
      if(supplierGroups.length)supplierQuery=supplierQuery.or(combineHotelOrGroups(supplierGroups));
      const ordered=supplierQuery.order("name",{ascending}).order("id",{ascending});
      const result=await bounded(signal=>(cursor?ordered.limit(PAGE_SIZE):ordered.range(firstWindow.supplierStart,firstWindow.supplierStart+firstWindow.supplierTake-1)).abortSignal(signal));
      if(!result||!Array.isArray(result.data)||result.data.length>PAGE_SIZE||result.data.some(row=>!row||typeof row!=="object"))supplierFailed=true;
      else supplierRows=result.data;
      if(cursor&&supplierFailed)return NextResponse.json({error:"Hotel page source unavailable"},{status:503,headers:safeHeaders});
    }
    // A failed supplier read must never shift the catalog offset beyond records
    // that have not yet been displayed: start again with catalog-only paging.
    const supplierVisible = supplierFailed ? 0 : supplierCount;
    const window = hotelPageWindow(page, supplierVisible, catalogCount, PAGE_SIZE);
    if (supplierFailed) supplierRows = [];
    let catalogFailed = Boolean(catalogCountResult.error);
    let catalogRows: Array<{ source_id: string; name: string; city: string | null; region:string|null; category: string; image_url: string | null; country_code:string|null;extract_country_hint:string|null;source_url:string;source_license:string;website:string|null;address:string|null;latitude:number;longitude:number;updated_at:string }> = [];
    const catalogTake=cursor?PAGE_SIZE-supplierRows.length:window.catalogTake;
    if (catalogTake > 0 && !catalogFailed && source!=="partner" && (cursor||window.catalogStart < catalogCount)) {
      let catalogQuery = supabase.from("hotel_catalog").select("source_id,name,city,region,category,image_url,country_code,extract_country_hint,source_url,source_license,website,address,latitude,longitude,updated_at").eq("source","osm").not("name","imatch",NON_PROPERTY_NAME_PATTERN);
      const groups=[...catalogGroups];
      if (name) catalogQuery = catalogQuery.ilike("name", nameLike);
      if (category) catalogQuery = catalogQuery.eq("category",category);
      if(cursor?.phase==="catalog")groups.push(hotelKeysetFilter(cursor,"source_id",ascending));
      if(groups.length)catalogQuery=catalogQuery.or(combineHotelOrGroups(groups));
      const ordered=catalogQuery.order("name",{ascending}).order("source_id",{ascending});
      const result=await bounded(signal=>(cursor?ordered.limit(catalogTake):ordered.range(window.catalogStart,window.catalogStart+window.catalogTake-1)).abortSignal(signal));
      if(!result||!Array.isArray(result.data)||result.data.length>catalogTake||result.data.some(row=>!row||typeof row!=="object"))catalogFailed=true;
      else catalogRows=result.data;
      if(cursor&&catalogFailed)return NextResponse.json({error:"Hotel page source unavailable"},{status:503,headers:safeHeaders});
    }
    if (supplierFailed && catalogFailed) {
      return NextResponse.json({ error: "Hotel listings are temporarily unavailable" }, { status: 502, headers: safeHeaders });
    }
    // Licensed Wikimedia overlays are independent of OSM upsert refreshes.
    // Lookup at most one page of exact OSM source IDs; failures never hide hotels.
    type LicensedMedia={source_id:string;image_url:string;author:string;license_name:string;license_url:string;commons_page:string};
    const commons=new Map<string,LicensedMedia>();
    const candidates=catalogRows.filter(item=>!hotelSourceImageUrl(item.image_url)).map(item=>item.source_id);
    if(candidates.length){
      const mediaResult=await bounded(signal=>supabase.from("hotel_catalog_media")
        .select("source_id,image_url,author,license_name,license_url,commons_page")
        .eq("source","osm").in("source_id",candidates.slice(0,24)).abortSignal(signal));
      for(const item of (Array.isArray(mediaResult?.data)?mediaResult.data:[]) as LicensedMedia[])commons.set(item.source_id,item);
    }
    // Page-bounded exact hotel partner matches. Never infer a bookable property from OSM name.
    // Public RLS exposes only approved, recently verified supplier hotel mappings.
    const bookingReady=new Set<string>();
    type ApprovedMapping=HotelBookingMapping & {catalog_source_id:string|null;reviewed_hotel_id:string|null};
    const sourceIds=catalogRows.map(row=>row.source_id);
    if(sourceIds.length){
      const linkResult=await bounded(signal=>supabase.from("hotel_booking_links")
        .select("catalog_source_id,reviewed_hotel_id,provider,provider_property_id,provider_property_url,affiliate_url,hotel_name_at_provider")
        .eq("catalog_source","osm").eq("active",true).eq("exact_property_verified",true).eq("program_approved",true)
        .gte("verified_at",new Date(Date.now()-180*86400000).toISOString())
        .in("catalog_source_id",sourceIds.slice(0,PAGE_SIZE)).limit(PAGE_SIZE*3).abortSignal(signal));
      for(const row of (Array.isArray(linkResult?.data)?linkResult.data:[]) as ApprovedMapping[]){
        if(row.catalog_source_id&&safeVerifiedHotelAffiliateUrl(row))bookingReady.add("osm:"+row.catalog_source_id);
      }
    }
    const supplierIds=supplierRows.map(row=>String(row.id));
    if(supplierIds.length){
      const linkResult=await bounded(signal=>supabase.from("hotel_booking_links")
        .select("catalog_source_id,reviewed_hotel_id,provider,provider_property_id,provider_property_url,affiliate_url,hotel_name_at_provider")
        .eq("active",true).eq("exact_property_verified",true).eq("program_approved",true)
        .gte("verified_at",new Date(Date.now()-180*86400000).toISOString()).in("reviewed_hotel_id",supplierIds.slice(0,PAGE_SIZE)).limit(PAGE_SIZE*3).abortSignal(signal));
      for(const row of (Array.isArray(linkResult?.data)?linkResult.data:[]) as ApprovedMapping[]){
        if(row.reviewed_hotel_id&&safeVerifiedHotelAffiliateUrl(row))bookingReady.add(row.reviewed_hotel_id);
      }
    }
    const listings = supplierRows
      .filter((hotel) => typeof hotel.name === "string" && hotel.name.trim() && typeof hotel.city === "string")
      .map((hotel) => ({
        id: hotel.id, name: hotel.name, city: hotel.city, stars: null,
        image: safeImage(hotel.image_url), affiliate_link: null, booking_ready: bookingReady.has(String(hotel.id)),
        category:hotel.category||"hotel",country:hotel.country_code,
        source:hotel.source_name==="GTH PRO Reviewed Hotel Partner"?"Reviewed hotel owner":"Verified partner listing",
      }));
    const osm = catalogRows.filter((hotel) => isDescriptiveHotelName(hotel.name)&&/^(node|way|relation)\/[1-9][0-9]{0,18}$/.test(hotel.source_id)&&hotel.source_url==="https://www.openstreetmap.org/"+hotel.source_id&&hotel.source_license==="ODbL-1.0")
      .map((hotel) => {
        const original=hotelSourceImageUrl(hotel.image_url);
        const licensed=original?null:commons.get(hotel.source_id);
        const licensedUrl=hotelSourceImageUrl(licensed?.image_url);
        return {
        id: "osm:" + hotel.source_id.replace("/", "-"), name: hotel.name,
        city:hotel.city||(isInHotelBounds(hotel.latitude,hotel.longitude,nearCity)?"Near "+matchingCity+" (mapped location)":hotel.region?"Region: "+hotel.region:"City not specified"),
        region:hotel.region,
        country:hotel.country_code,
        location_scope:hotel.city?"OSM city tag":isInHotelBounds(hotel.latitude,hotel.longitude,nearCity)?"Approximate nearby coordinate; no administrative city claim":hotel.region?"OSM region tag; city unspecified":"Geofabrik extract hint (not verified country)",
        category:hotel.category, stars: null, image: original||licensedUrl||"/placeholder.jpg", affiliate_link: null,
        booking_ready: bookingReady.has("osm:"+hotel.source_id),
        image_attribution:licensed&&licensedUrl?{
          author:licensed.author,license:licensed.license_name,
          license_url:licensed.license_url,commons_page:licensed.commons_page
        }:null,
        source_url:hotel.source_url, hotel_website:hotel.website, address:hotel.address,
        latitude:hotel.latitude, longitude:hotel.longitude, updated_at:hotel.updated_at,
        source: "OpenStreetMap", source_license: "ODbL-1.0",
        };
      });
    // Name equality is not proof of duplicate physical properties; do not
    // discard unrelated hotels solely because they share a public name.
    const results = [...listings, ...osm];
    const visibleTotal = (supplierFailed ? 0 : supplierCount) + (catalogFailed ? 0 : catalogCount);
    const partial = supplierFailed || catalogFailed;
    // A database read failure is not evidence of zero hotel records.
    if(partial && results.length===0) {
      return NextResponse.json({error:"Hotel directory source temporarily unavailable"}, {status:503,headers:safeHeaders});
    }
    const lastCatalog=catalogRows.at(-1),lastSupplier=supplierRows.at(-1);
    const nextCursor=geoAvailable&&!partial&&page<100?(lastCatalog?encodeHotelCursor(scope,page+1,"catalog",lastCatalog.name,lastCatalog.source_id):lastSupplier?encodeHotelCursor(scope,page+1,"supplier",lastSupplier.name,String(lastSupplier.id)):null):null;
    return NextResponse.json(results, { headers: {
      ...(nextCursor?{"X-GTH-Next-Cursor":nextCursor}:{}),
      ...safeHeaders, "X-GTH-Country":country, "X-GTH-Total":String(visibleTotal), "X-GTH-Partial":String(partial), "X-GTH-Page": String(page), "X-GTH-Page-Size": String(PAGE_SIZE),
      "X-GTH-Has-More": String(page<100 && results.length > 0 && page * PAGE_SIZE < visibleTotal),
    } });
  } catch {
    return NextResponse.json({ error: "Hotel listings are temporarily unavailable" }, { status: 502, headers: safeHeaders });
  }
}
