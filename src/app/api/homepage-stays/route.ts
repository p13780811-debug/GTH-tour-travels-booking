import {getCachedFlightHotelProfiles,getFreeHotelProfiles} from "@/lib/travel/nuitee-free-hotels";
import {buildHotelProfileCards} from "@/lib/travel/hotel-profile-cards";
import {cardStay} from "@/lib/router/deepLinkFactory";
const markets={Mumbai:"IN",Kolkata:"IN",Dubai:"AE",Tokyo:"JP",London:"GB"} as const;
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,city=params.get("city")||"";
 const refresh=params.get("refresh")==="1";
 if(!Object.hasOwn(markets,city)||params.getAll("city").length!==1||params.getAll("refresh").length>1||(params.has("refresh")&&!refresh)||[...params.keys()].some(k=>k!=="city"&&k!=="refresh"))return Response.json({error:"Invalid city"},{status:400,headers:{"Cache-Control":"no-store"}});
 const country=markets[city as keyof typeof markets];
 const now=new Date(),dates=cardStay(now);
 try{
  let data=await getCachedFlightHotelProfiles(country,city).catch(()=>({items:[],hasMore:false}));
  if(refresh&&!data.items.length)data=await getFreeHotelProfiles(country,city,1);
  const items=buildHotelProfileCards(data.items,city,country,{checkin:dates.checkin,checkout:dates.checkout,occupancies:[{adults:2,children:[]}],currency:"INR"},now).filter(p=>p.image).slice(0,8).map(({id,name,city,image,href})=>({id,name,city,image,href}));
  return Response.json({items},{headers:{"Cache-Control":items.length&&!refresh?"public, max-age=300, s-maxage=3600":"no-store","X-Content-Type-Options":"nosniff"}});
 }catch{return Response.json({items:[]},{headers:{"Cache-Control":"no-store"}});}
}
