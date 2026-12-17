import "server-only";
import {authenticatedStorage} from "@/lib/security/auth";
import {enforceRateLimit} from "@/lib/security/rate-limit";
import {readJson,RequestError} from "@/lib/security/request";
import {validPredictionSlug} from "@/lib/sports/core";
import {getMatchDetail} from "@/lib/sports/hub";
import {entitled,researchEdition} from "@/lib/sports/members";

function reply(status:number,data:object={}){
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex","Vary":"Authorization"}});
}
export async function POST(req:Request){
  try{
    if(req.headers.get("origin")!==new URL(req.url).origin || req.headers.get("sec-fetch-site")==="cross-site")return reply(403);
    if(!/^Bearer [^\s]{1,8192}$/.test(req.headers.get("authorization")||""))return reply(401);
    const body=await readJson(req,512);
    if(Object.keys(body).some(key=>key!=="slug") || !validPredictionSlug(body.slug))return reply(400);
    await enforceRateLimit(req,"enquiries");
    const {user}=await authenticatedStorage(req);
    if(!entitled(user.app_metadata,body.slug))return reply(403);
    const detail=await getMatchDetail(body.slug);
    if(!detail||detail.match.predictionSlug!==body.slug)return reply(404);
    const edition=researchEdition(detail.match);
    return edition?reply(200,edition):reply(404);
  }catch(error){
    return reply(error instanceof RequestError&&[400,401,403,413,415,429].includes(error.status)?error.status:503);
  }
}
