import {NextResponse} from "next/server";
import {HOTEL_COUNTRIES,resolveHotelAudience,nearestHotelProfiles} from "@/lib/travel/hotel-audience";
import {getFreeHotelProfiles,getCachedFlightHotelProfiles} from "@/lib/travel/nuitee-free-hotels";
export async function GET(request:Request){
  const url=new URL(request.url),cached=url.searchParams.has("cached");
  if(cached){
    if(url.searchParams.getAll("cached").length!==1||url.searchParams.get("cached")!=="1"||!url.searchParams.has("country")||!url.searchParams.get("city")||(url.searchParams.has("page")&&url.searchParams.get("page")!=="1"))return NextResponse.json({error:"Choose an exact cached city"}, {status:400,headers:{"Cache-Control":"no-store"}});
    url.searchParams.delete("cached");
  }
  let area;try{area=resolveHotelAudience(cached?new Request(url,{headers:request.headers}):request);}catch{return NextResponse.json({error:"Choose a valid country and optional city"},{status:400,headers:{"Cache-Control":"no-store"}});}
  const scope={country:area.country,city:area.city,page:area.page};
  const headers={"Cache-Control":area.explicit?"public, s-maxage=86400, stale-while-revalidate=3600":"private, no-store","X-Content-Type-Options":"nosniff"};
  if(!area.country)return NextResponse.json({scope,countries:HOTEL_COUNTRIES,nearby:[],items:[],hasMore:false,available:true},{headers});
  try{
    // Explicit destination browsing uses existing seven-day snapshots only.
    // No supplier refresh, country-wide fallback, or visitor-IP substitution.
    if(cached){
      const page=await getCachedFlightHotelProfiles(area.country,area.city);
      const normalize=(s:string)=>s.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
      const nearby=page.items.filter(item=>item.country===area.country&&typeof item.city==="string"&&normalize(item.city)===normalize(area.city)).slice(0,24);
      return NextResponse.json({scope,countries:HOTEL_COUNTRIES,nearby,items:[],hasMore:false,available:true,stale:Boolean(page.stale),partial:Boolean(page.stale)},{headers:{"Cache-Control":nearby.length&&!page.stale?"public, s-maxage=300":"private, no-store","X-Content-Type-Options":"nosniff"}});
    }
    const [localResult,countryResult]=await Promise.allSettled([
      area.city&&area.page===1?getFreeHotelProfiles(area.country,area.city,1):Promise.resolve({items:[],hasMore:false}),
      getFreeHotelProfiles(area.country,"",area.page),
    ]);
    if(localResult.status==="rejected"&&countryResult.status==="rejected")throw Error("Hotel previews unavailable");
    const local=localResult.status==="fulfilled"?localResult.value:{items:[],hasMore:false};
    const country=countryResult.status==="fulfilled"?countryResult.value:{items:[],hasMore:false};
    if(countryResult.status==="rejected"&&!local.items.length)throw Error("Hotel previews unavailable");
    const stale=Boolean(("stale" in local&&local.stale)||("stale" in country&&country.stale));
    const partial=localResult.status==="rejected"||countryResult.status==="rejected"||stale;
    const nearby=nearestHotelProfiles(local.items,area.point).slice(0,4),seen=new Set(nearby.map(item=>item.id));
    return NextResponse.json({scope,countries:HOTEL_COUNTRIES,nearby,items:country.items.filter(item=>!seen.has(item.id)),hasMore:country.hasMore&&area.page<100,available:true,partial,stale},{headers:partial?{...headers,"Cache-Control":"private, no-store"}:headers});
  }catch{return NextResponse.json({scope,countries:HOTEL_COUNTRIES,nearby:[],items:[],hasMore:false,available:false,error:"Local hotel previews could not be checked. Use the worldwide booking search or retry."},{status:503,headers:{"Cache-Control":"private, no-store"}});}
}
