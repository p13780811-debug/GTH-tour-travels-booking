import "server-only";
import {authenticatedStorage} from "@/lib/security/auth";
import {enforceRateLimit} from "@/lib/security/rate-limit";
import {readJson,RequestError} from "@/lib/security/request";
import {validPredictionSlug} from "@/lib/sports/core";
import {getMatchDetail} from "@/lib/sports/hub";
import {alertChannels,entitled,matchBrief} from "@/lib/sports/members";

function reply(status:number,data:object={}){
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex","Vary":"Authorization"}});
}
export async function POST(req:Request){
  try{
    if(req.headers.get("origin")!==new URL(req.url).origin || req.headers.get("sec-fetch-site")==="cross-site")return reply(403);
    if(!/^Bearer [^\s]{1,8192}$/.test(req.headers.get("authorization")||""))return reply(401);
    const body=await readJson(req,512);
    if(Object.keys(body).some(key=>key!=="slug") || (body.slug!==undefined&&!validPredictionSlug(body.slug)))return reply(400);
    await enforceRateLimit(req,"enquiries");
    const {user}=await authenticatedStorage(req);
    if(!entitled(user.app_metadata))return reply(403);
    const detail=body.slug?await getMatchDetail(body.slug):null;
    if(body.slug&&!detail)return reply(404);
    return reply(200,{notes:detail?matchBrief(detail.match):[],channels:alertChannels(
      process.env.GTH_SPORTS_TELEGRAM_REQUEST_URL,process.env.GTH_SPORTS_WHATSAPP_REQUEST_URL)});
  }catch(error){
    return reply(error instanceof RequestError&&[400,401,403,413,415,429].includes(error.status)?error.status:503);
  }
}
