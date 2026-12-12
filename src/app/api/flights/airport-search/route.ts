import {validAirportSearch} from "@/lib/flights/arrival-marketplace";
import {searchWorldwideAirports} from "@/lib/flights/worldwide-airports.server";
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,values=params.getAll("q"),q=values[0];
 if([...params.keys()].length!==1||values.length!==1||!validAirportSearch(q))return Response.json([],{status:400,headers:{"Cache-Control":"no-store"}});
 try{return Response.json(await searchWorldwideAirports(q),{headers:{"Cache-Control":"public, max-age=86400, s-maxage=604800","X-Content-Type-Options":"nosniff"}});
 }catch{return Response.json([],{status:503,headers:{"Cache-Control":"no-store"}});}
}
