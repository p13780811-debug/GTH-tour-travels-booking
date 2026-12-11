import manifest from "./campaigns.json";
import {networks,validateManifest,dueCampaigns,dayIST,cap} from "./planner.mjs";
import {config,publish} from "./meta.mjs";
async function fingerprint(value) {
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}
export default {
  fetch(){return new Response("Not found",{status:404,headers:{"Cache-Control":"no-store"}});},
  async scheduled(controller,env,ctx) {
    ctx.waitUntil((async()=>{
      if(env.MARKETING_LIVE!=="true") {console.log(JSON.stringify({mode:"disabled",approved:validateManifest(manifest).length}));return;}
      const stub=env.PUBLISH_LEDGER.get(env.PUBLISH_LEDGER.idFromName("gth-marketing-v1"));
      const res=await stub.fetch("https://internal.invalid/tick",{method:"POST"});
      if(!res.ok) throw Error("marketing_tick_failed");
      console.log(await res.text());
    })());
  }
};
export class PublishLedger {
  constructor(ctx,env){this.ctx=ctx;this.env=env;}
  async fetch(request){
    if(request.method!=="POST"||new URL(request.url).pathname!=="/tick"||this.env.MARKETING_LIVE!=="true") return new Response("Not found",{status:404});
    const summary=[];
    for(const network of networks){
      const c=config(this.env,network);
      if(!c){summary.push({network,status:"credentials_missing"});continue;}
      const now=Date.now(), day=dayIST(now), dailyCap=cap(this.env[network==="facebook"?"FACEBOOK_DAILY_CAP":"INSTAGRAM_DAILY_CAP"]);
      const candidates=dueCampaigns(manifest,now,network);
      let selected=null;
      for(const p of candidates){
        const captionHash=await fingerprint(p.caption.normalize("NFKC").replace(/\s+/g," ").toLowerCase());
        const claimed=await this.ctx.storage.transaction(async txn=>{
          const dayKey="day:"+network+":"+day, slotKey="last:"+network, key="post:"+network+":"+p.id, imageKey="image:"+network+":"+p.image, captionKey="caption:"+network+":"+captionHash, categoryKey=dayKey+":"+p.category, holdKey="hold:"+dayKey;
          const [count,last,record,used,usedCaption,categoryCount,hold]=await Promise.all([txn.get(dayKey),txn.get(slotKey),txn.get(key),txn.get(imageKey),txn.get(captionKey),txn.get(categoryKey),txn.get(holdKey)]);
          if((count||0)>=dailyCap||(categoryCount||0)>=10||now-(last||0)<30*60_000||record||used||usedCaption||hold) return false;
          // Reserve before network I/O. Unknown outcomes remain held, not retried automatically.
          await txn.put({[dayKey]:(count||0)+1,[categoryKey]:(categoryCount||0)+1,[slotKey]:now,[key]:{state:"claimed",at:now},[imageKey]:p.id,[captionKey]:p.id,[holdKey]:p.id});
          return true;
        });
        if(claimed){selected=p;break;}
      }
      if(!selected){summary.push({network,status:"no_eligible_campaign"});continue;}
      const key="post:"+network+":"+selected.id;
      try{
        const receipt=await publish(c,network,selected);
        await this.ctx.storage.transaction(async txn=>{
          await txn.put(key,{state:"published",receipt,at:Date.now()});
          await txn.delete("hold:day:"+network+":"+day);
        });
        summary.push({network,id:selected.id,status:"published",receipt});
      }catch(e){
        const reason=/^(?:provider_(?:transport_uncertain|response_uncertain|receipt_missing|http_\d{3})|container_receipt_missing|instagram_quota_unconfirmed|instagram_container_not_ready|unsupported_network)$/.test(e?.message||"")?e.message:"unknown_outcome";
        await this.ctx.storage.put(key,{state:"held",reason,at:Date.now()});
        summary.push({network,id:selected.id,status:"held",reason});
      }
    }
    return Response.json(summary);
  }
}
