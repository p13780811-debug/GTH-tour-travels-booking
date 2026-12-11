import {captionFor} from "./planner.mjs";
export function config(env, network) {
  const version=env.META_GRAPH_VERSION;
  const id=network==="facebook"?env.META_PAGE_ID:env.META_IG_USER_ID;
  const token=network==="facebook"?env.META_PAGE_TOKEN:env.META_IG_TOKEN;
  if(!/^v\d{2}\.0$/.test(version||"")||!/^\d{5,30}$/.test(id||"")||typeof token!=="string"||token.length<20) return null;
  return {base:"https://graph.facebook.com/"+version,id,token};
}
async function graph(c,path,params,method="POST",fetcher=fetch) {
  const url=new URL(c.base+"/"+path);
  const options={method,headers:{Authorization:"Bearer "+c.token},redirect:"error",signal:AbortSignal.timeout(12000)};
  if(method==="GET") for(const [k,v] of Object.entries(params)) url.searchParams.set(k,v);
  else options.body=new URLSearchParams(params);
  let response;
  try {response=await fetcher(url,options);} catch {throw Error("provider_transport_uncertain");}
  if(!response.ok) throw Error("provider_http_"+response.status);
  let data;try{data=await response.json();}catch{throw Error("provider_response_uncertain");}
  if(!data||data.error) throw Error("provider_response_uncertain");
  return data;
}
const validId = id => typeof id==="string" && /^[0-9_]{1,80}$/.test(id);
export async function publish(c,network,p,fetcher=fetch) {
  if(network==="facebook") {
    const data=await graph(c,c.id+"/photos",{url:p.image,caption:captionFor(p,network),published:"true"},"POST",fetcher);
    if(!validId(data.post_id||data.id)) throw Error("provider_receipt_missing");
    return data.post_id||data.id;
  }
  if(network!=="instagram") throw Error("unsupported_network");
  const limit=await graph(c,c.id+"/content_publishing_limit",{fields:"quota_usage,config"},"GET",fetcher);
  const row=limit.data?.[0];
  if(!Number.isFinite(row?.quota_usage)||!Number.isFinite(row?.config?.quota_total)||row.quota_usage>=row.config.quota_total) throw Error("instagram_quota_unconfirmed");
  const created=await graph(c,c.id+"/media",{image_url:p.image,caption:captionFor(p,network)},"POST",fetcher);
  if(!validId(created.id)) throw Error("container_receipt_missing");
  // A container is not a published post. Never publish until processing is finished.
  for(let i=0;i<3;i++) {
    if(i) await new Promise(r=>setTimeout(r,1500));
    const status=await graph(c,created.id,{fields:"status_code"},"GET",fetcher);
    if(status.status_code==="FINISHED") {
      const posted=await graph(c,c.id+"/media_publish",{creation_id:created.id},"POST",fetcher);
      if(!validId(posted.id)) throw Error("provider_receipt_missing");
      return posted.id;
    }
    if(status.status_code!=="IN_PROGRESS") break;
  }
  throw Error("instagram_container_not_ready");
}
