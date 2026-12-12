import {parseAirportIataQuery} from "@/lib/flights/arrival-marketplace";
import {resolveWorldwideAirport,nearbyWorldwideAirports} from "@/lib/flights/worldwide-airports.server";
export async function GET(request:Request){
 const iata=parseAirportIataQuery(new URL(request.url).searchParams);
 if(!iata)return Response.json({error:"Invalid IATA code"},{status:400,headers:{"Cache-Control":"no-store"}});
 try{
 const airport=await resolveWorldwideAirport(iata);
 if(!airport)return Response.json({error:"Airport not found"},{status:404,headers:{"Cache-Control":"public, max-age=300, s-maxage=3600"}});
 return Response.json({airport:{iata,...airport},nearby:await nearbyWorldwideAirports(iata)},{headers:{"Cache-Control":"public, max-age=86400, s-maxage=604800","X-Content-Type-Options":"nosniff"}});
 }catch{return Response.json({error:"Airport reference temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
