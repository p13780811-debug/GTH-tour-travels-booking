import {authenticatedStorage} from "@/lib/security/auth";
import {hotelPartnerWriter} from "@/lib/hotels/partner-server";
import {enforceRateLimit} from "@/lib/security/rate-limit";
import {readJson,RequestError,requestError} from "@/lib/security/request";
import {isOwnerPropertyId,validateDirectCheckout} from "@/lib/travel/owner-direct-checkout";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function POST(request:Request){
 try{
  const {user}=await authenticatedStorage(request);
  if(user.app_metadata?.role!=="admin")throw new RequestError("Administrator permission required",403);
  await enforceRateLimit(request,"submissions");
  const input=await readJson(request,2500),id=input.hotel_id;
  if(!isOwnerPropertyId(id)||!["enable","disable"].includes(String(input.action)))throw new RequestError("Invalid property action",400);
  const db=hotelPartnerWriter();
  if(input.action==="disable"){
   const {error}=await db.from("hotel_direct_booking_connections").update({enabled:false,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("hotel_id",id);
   if(error)throw new RequestError("Direct booking configuration unavailable",503);
   return Response.json({enabled:false},{headers});
  }
  if(input.identity_verified!==true||input.checkout_verified!==true)throw new RequestError("Verify exact property and checkout contract first",400);
  const config=validateDirectCheckout(input);if(!config)throw new RequestError("Invalid direct checkout URL or parameters",400);
  const {data:submission,error:submissionError}=await db.from("hotel_partner_submissions").select("id").eq("published_hotel_id",id).eq("status","approved").maybeSingle();
  const {data:hotel,error:hotelError}=await db.from("hotels").select("id").eq("id",id).eq("source_name","GTH PRO Reviewed Hotel Partner").eq("is_public",true).eq("media_rights_verified",true).maybeSingle();
  if(submissionError||hotelError||!submission||!hotel)throw new RequestError("Approved owner listing required",409);
  const {error}=await db.from("hotel_direct_booking_connections").upsert({hotel_id:id,...config,enabled:true,reviewed_by:user.id,reviewed_at:new Date().toISOString()},{onConflict:"hotel_id"});
  if(error)throw new RequestError("Direct booking configuration unavailable",503);
  return Response.json({enabled:true},{headers});
 }catch(error){return requestError(error);}
}
