import "server-only";
import {fallbackDeals,interleaveDeals,type DealCard} from "./deals-catalog";
import {activeApprovedKlookPromos,buildTrackedKlookDealsHref} from "./approved-klook-promos";

// Fixed supplier origins only. The Travelpayouts API confirms project subscription
// for a target; general searches are NOT proof of active campaigns or discounts.
const targets:Record<string,{url:string;hosts:string[]}>={
 aviasales:{url:"https://www.aviasales.com/",hosts:["aviasales"]},
 airhelp:{url:"https://www.airhelp.com/",hosts:["airhelp"]},
 compensair:{url:"https://www.compensair.com/",hosts:["compensair"]},
 ekta:{url:"https://ektatraveling.com/",hosts:["ektatraveling"]},
 yesim:{url:"https://yesim.app/",hosts:["yesim"]},
 welcome:{url:"https://welcomepickups.com/",hosts:["welcomepickups","welcome-pickups"]},
 gettransfer:{url:"https://gettransfer.com/",hosts:["gettransfer"]},
 radical:{url:"https://radicalstorage.com/",hosts:["radicalstorage"]},
 klook:{url:"https://www.klook.com/deals/",hosts:["klook"]},
 wegotrip:{url:"https://wegotrip.com/",hosts:["wegotrip"]},
 gocity:{url:"https://gocity.com/",hosts:["gocity"]},
 kkday:{url:"https://www.kkday.com/",hosts:["kkday"]},
 kiwitaxi:{url:"https://kiwitaxi.com/",hosts:["kiwitaxi"]},
 intui:{url:"https://www.intui.travel/",hosts:["intui","intuitravel"]},
 qeeq:{url:"https://www.qeeq.com/",hosts:["qeeq"]},
 localrent:{url:"https://localrent.com/",hosts:["localrent"]},
 tiqets:{url:"https://www.tiqets.com/",hosts:["tiqets"]},
 "klook-stays":{url:"https://www.klook.com/destination/c178-goa/3-hotel/",hosts:["klook"]},
};
function safeShortLink(raw:unknown,hosts:string[]):string|null{
 if(typeof raw!=="string"||raw.length>2048||/[\u0000-\u0020\\]/u.test(raw))return null;
 try{
  const u=new URL(raw);
  const allowed=["tpo.lv","tp.st",...hosts.flatMap(h=>[h+".tpo.lv",h+".tp.st"])];
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!allowed.includes(u.hostname)||!/^\/[A-Za-z0-9_-]{3,100}$/.test(u.pathname))return null;
  if([...u.searchParams.keys()].some(k=>k!=="erid"))return null;
  return u.href;
 }catch{return null;}
}
type LinkRow={url?:unknown;code?:unknown;partner_url?:unknown};
export type DealsPayload={offers:DealCard[];source:"partner_links_api"|"approved_config"|"mixed";updatedAt:string;apiLinks:number};
export async function loadDeals(now=Date.now(),fetcher:typeof fetch=fetch):Promise<{payload:DealsPayload;ttl:number}>{
 const cards=fallbackDeals();
 const token=process.env.TRAVELPAYOUTS_TOKEN||process.env.TRAVELPAYOUTS_API_TOKEN;
 const marker=process.env.TRAVELPAYOUTS_MARKER?.trim()||"";
 // The existing public project ID is preserved if the deployment lacks the optional TRS alias.
 const trs=process.env.TRAVELPAYOUTS_TRS?.trim()||new URL(buildTrackedKlookDealsHref()).searchParams.get("trs")||"";
 let apiLinks=0;
 const candidates=cards.filter(c=>Object.hasOwn(targets,c.id));
 if(token&&/^\d{1,12}$/.test(marker)&&/^\d{1,12}$/.test(trs)){
  const batches=Array.from({length:Math.ceil(candidates.length/10)},(_,i)=>candidates.slice(i*10,i*10+10));
  await Promise.all(batches.map(async batch=>{
   try{
    const res=await fetcher("https://api.travelpayouts.com/links/v1/create",{
     method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(2500),
     headers:{"X-Access-Token":token,"Content-Type":"application/json",Accept:"application/json"},
     body:JSON.stringify({marker:Number(marker),trs:Number(trs),shorten:true,links:batch.map(c=>({url:targets[c.id].url,sub_id:"gth_deals_"+c.id.replace(/-/g,"_")}))})
    });
    if(!res.ok){await res.body?.cancel();return;}
    const raw=await res.text();if(raw.length>64000)return;
    const data=JSON.parse(raw) as {code?:unknown;result?:{marker?:unknown;trs?:unknown;links?:LinkRow[]}};
    if(data.code!=="success"||String(data.result?.marker)!==marker||String(data.result?.trs)!==trs||!Array.isArray(data.result?.links)||data.result.links.length>10)return;
    for(const card of batch){
     const target=targets[card.id];
     const matches=data.result.links.filter(row=>row?.url===target.url&&row.code==="success");
     if(matches.length!==1)continue;
     const safe=safeShortLink(matches[0].partner_url,target.hosts);
     if(safe){card.href=safe;card.tracking="api_link";apiLinks++;}
    }
   }catch{/* Preserve the reviewed fallback; never log provider payloads or secrets. */}
  }));
 }
 const promos=activeApprovedKlookPromos(now).map(p=>({
  id:"promo-"+p.id,partner:"Klook",category:"Tours & experiences",title:p.title,description:p.discountLabel+" · "+p.conditions,href:"/api/travel/klook-deals",image:"/images/mega/tours.jpg",kind:"promo_code",tracking:"approved_link",code:p.code,expiresAt:p.expiresAtUtc
 } satisfies DealCard));
 const expires=promos.reduce((min,p)=>Math.min(min,Math.floor((Date.parse(p.expiresAt)-now)/1000)-1),43200);
 const ttl=Math.max(1,Math.min(expires,apiLinks===candidates.length?43200:300));
 return {payload:{offers:[...promos,...interleaveDeals(cards)],source:apiLinks===0?"approved_config":apiLinks===candidates.length?"partner_links_api":"mixed",updatedAt:new Date(now).toISOString(),apiLinks},ttl};
}
