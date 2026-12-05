import {NextResponse} from "next/server";
import {createTravelPublicClient} from "@/lib/supabase/travel-public-client";
import {createPublicReadShield} from "@/lib/supabase/public-read-shield";
const shield=createPublicReadShield({deadlineMs:3500});
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(req:Request){
 try{
  const data=await shield.run(async signal=>{
   const db=createTravelPublicClient();
   if(!db)throw Error("Destination catalog unavailable");
   const result=await db.from("destinations").select("slug,name,country,country_code,description").is("is_active",true).order("slug").limit(100).abortSignal(signal);
   if(result.error||!Array.isArray(result.data)||result.data.length>100||result.data.some(row=>!row||typeof row.slug!=="string"||typeof row.name!=="string"))throw Error("Destination catalog unavailable");
   return result.data;
  },req.signal);
  return NextResponse.json(data,{headers});
 }catch{return NextResponse.json({error:"Data unavailable"},{status:503,headers});}
}
