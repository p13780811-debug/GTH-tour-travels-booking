import {timingSafeEqual} from "node:crypto";
import {readJson,requestError} from "@/lib/security/request";
import {isLeague,parseQuery,validFeed} from "@/lib/sports/core";
import {getHub,refreshSports} from "@/lib/sports/hub";
import {initializeBudget,MAX_BUDGET,productionSports} from "@/lib/sports/store";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(value:unknown,status=200)=>Response.json(value,{status,headers});
export async function GET(req:Request){
  const query=parseQuery(new URL(req.url).searchParams);
  if(!query)return json({error:"Invalid sports filters"},400);
  return json(await getHub(query));
}
function owner(req:Request){
  const secret=process.env.CRON_SECRET;
  const auth=req.headers.get("authorization");
  if(!secret||secret.length<24||secret.length>512||!auth||auth.length>519)return false;
  const a=Buffer.from(auth),b=Buffer.from("Bearer "+secret);
  return a.length===b.length&&timingSafeEqual(a,b);
}
// No browser, bot, page load, scheduled job or preview can refresh provider data.
// Owner operator must explicitly attest the free entitlement and initialize a
// durable allowance before the first refresh. There is intentionally no reset.
export async function POST(req:Request){
  if(!productionSports()||new URL(req.url).hostname!=="www.gthproglobal.com"||!owner(req))return json({error:"Not authorized"},403);
  if(new URL(req.url).search||req.headers.get("sec-fetch-site")==="cross-site")return json({error:"Invalid request"},400);
  try{
    const body=await readJson(req,1024);
    if(body.confirmFreeTier!==true)return json({error:"Free entitlement confirmation required"},400);
    if(body.action==="initialize"){
      if(Object.keys(body).some(k=>!["action","confirmFreeTier","credits"].includes(k))||typeof body.credits!=="number"||!Number.isInteger(body.credits)||body.credits<1||body.credits>MAX_BUDGET)return json({error:"Invalid allowance"},400);
      return json({status:await initializeBudget(body.credits)?"initialized":"blocked"});
    }
    if(body.action!=="refresh"||Object.keys(body).some(k=>!["action","confirmFreeTier","sport","feed"].includes(k))||!isLeague(body.sport)||!validFeed(body.sport,body.feed))return json({error:"Invalid sport or feed"},400);
    return json({status:await refreshSports(body.sport,body.feed)});
  }catch(error){return requestError(error);}
}
