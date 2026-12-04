import {loadDeals} from "@/lib/travel/deals-feed";
import {readPublicEdgeCache,storePublicEdgeCache} from "@/lib/security/public-edge-cache";

export const runtime="nodejs";
export const dynamic="force-dynamic";
let pending:ReturnType<typeof loadDeals>|undefined;
export async function GET(request:Request){
 const url=new URL(request.url);
 if(url.search||url.hash)return Response.json({error:"Invalid deals request"},{status:400,headers:{"Cache-Control":"no-store"}});
 // This endpoint is invariant across users. Keep credentials out of the regional
 // cache key and out of the response; the original request is never forwarded.
 const publicRequest=new Request(url.origin+"/api/deals");
 const cached=await readPublicEdgeCache(publicRequest);
 if(cached)return cached;
 // An I/O promise belongs to the Worker request that created it.
 const job=process.env.GTH_CLOUDFLARE_INGRESS==="1"?loadDeals():pending??(pending=loadDeals());
 try{
  const {payload,ttl}=await job;
  const response=Response.json(payload,{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  return await storePublicEdgeCache(publicRequest,response,Date.now()+(ttl+1)*1000);
 }finally{if(pending===job)pending=undefined;}
}
