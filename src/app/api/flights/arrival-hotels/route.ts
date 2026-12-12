import {resolveWorldwideAirport} from "@/lib/flights/worldwide-airports.server";
import {parseAirportIataQuery,selectArrivalHotels} from "@/lib/flights/arrival-marketplace";
import {getCachedFlightHotelProfiles} from "@/lib/travel/nuitee-free-hotels";
import {createTravelPublicClient} from "@/lib/supabase/travel-public-client";
import {createAnonymousPublicClient} from "@/lib/supabase/public-client";
import {hotelSourceImageUrl} from "@/lib/travel/hotel-source-image";
import {cityLabels} from "@/lib/travel/hotel-geo-bounds";
const noStore={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const cacheHeaders={"Cache-Control":"public, max-age=86400, s-maxage=604800","X-Content-Type-Options":"nosniff"};
const crawler=/bot|crawler|spider|slurp|preview|headless|curl|wget|python-requests|facebookexternalhit/i;
export async function GET(request:Request){
 const iata=parseAirportIataQuery(new URL(request.url).searchParams);
 if(!iata)return Response.json({error:"Invalid IATA code"},{status:400,headers:noStore});
 const airport=await Promise.resolve().then(()=>resolveWorldwideAirport(iata)).catch(()=>undefined);
 if(airport===undefined)return Response.json({error:"Airport reference temporarily unavailable"},{status:503,headers:noStore});
 if(!airport)return Response.json({error:"Airport not found"},{status:404,headers:noStore});
 const scope={country:airport.countryCode,city:airport.city,page:1};
 const empty={scope,nearby:[],items:[],available:true,partial:true,placeId:null};
 if(crawler.test(request.headers.get("user-agent")||"bot")||!airport.city)return Response.json(empty,{headers:noStore});
 // Exact dataset city; never accept caller-supplied city, country, dates or guest data.
 const city=airport.city.normalize("NFKC").trim().replace(/\s+/g," ");
 if(city.length<2||city.length>80||!/^[\p{L}\p{M}\p{N} .’'-]+$/u.test(city))return Response.json(empty,{headers:noStore});
 const key=new Request(new URL("/api/flights/arrival-hotels?iata="+iata,request.url));
 const edge=(globalThis.caches as unknown as {default?:Cache}|undefined)?.default;
 try{const hit=await edge?.match(key);if(hit)return hit;}catch{/* optional edge cache */}
 const dbRead=async()=>{
  const db=createTravelPublicClient(),signal=AbortSignal.timeout(3500),labels=cityLabels(city);
  const hotelQuery=(client:ReturnType<typeof createTravelPublicClient>)=>client.from("hotels").select("id,name,city,country_code,address,image_url").eq("country_code",airport.countryCode).in("city",labels).eq("is_public",true).eq("media_rights_verified",true).not("source_name","is",null).not("source_url","is",null).order("name").limit(24).abortSignal(signal);
  let [hotels,destinations]=await Promise.all([
   hotelQuery(db),
   db.from("destinations").select("name,country_code,nuitee_place_id").eq("country_code",airport.countryCode).in("name",labels).eq("is_active",true).limit(3).abortSignal(signal)
  ]);
  // The existing public hotel directory may still be in Core while destinations live in Travel.
  if(hotels.error||!hotels.data?.length){try{const directory=createAnonymousPublicClient();if(directory&&!signal.aborted){const fallback=await hotelQuery(directory);if(!fallback.error)hotels=fallback;}}catch{/* preserve current partial result */}}
  const ids=new Set((destinations.error?[]:destinations.data||[]).map(row=>row.nuitee_place_id).filter((id):id is string=>typeof id==="string"&&/^[A-Za-z0-9_-]{5,255}$/.test(id)));
  const items=(hotels.error?[]:hotels.data||[]).flatMap(row=>{const image=hotelSourceImageUrl(row.image_url);return image?[{id:row.id,name:row.name,city:row.city,country:row.country_code,address:row.address,image,latitude:null,longitude:null}]:[];});
  return {items,placeId:ids.size===1?[...ids][0]:null,partial:!!hotels.error||!!destinations.error};
 };
 const [cached,db]=await Promise.allSettled([getCachedFlightHotelProfiles(airport.countryCode,city),dbRead()]);
 const items=[...(cached.status==="fulfilled"?cached.value.items:[]),...(db.status==="fulfilled"?db.value.items:[])];
 const result={...empty,items,placeId:db.status==="fulfilled"?db.value.placeId:null,partial:cached.status==="rejected"||db.status==="rejected"||(db.status==="fulfilled"&&db.value.partial)};
 const selected=selectArrivalHotels(result,airport);
 const usable=!!selected&&[...selected.nearby,...selected.city].some(h=>h.image);
 const response=Response.json(result,{headers:usable&&!result.partial?cacheHeaders:{"Cache-Control":"public, max-age=60, s-maxage=300","X-Content-Type-Options":"nosniff"}});
 try{await edge?.put(key,response.clone());}catch{/* optional edge cache */}
 return response;
}
