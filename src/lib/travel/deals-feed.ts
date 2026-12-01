import "server-only";
import {approvedDiscoveryHref} from "../router/deepLinkFactory";
import {fallbackDeals,interleaveDeals,type DealCard} from "./deals-catalog";
import {flightPartnerPrograms} from "../flights/partners";
import {activeApprovedKlookPromos,buildTrackedKlookDealsHref} from "./approved-klook-promos";

// Fixed supplier origins only. The Travelpayouts API confirms project subscription
// for a target; general searches are NOT proof of active campaigns or discounts.
const targets:Record<string,{url:string;hosts:string[]}>={
 aviasales:{url:approvedDiscoveryHref("https://www.aviasales.com/"),hosts:["aviasales"]},
 airhelp:{url:approvedDiscoveryHref("https://www.airhelp.com/"),hosts:["airhelp"]},
 compensair:{url:approvedDiscoveryHref("https://www.compensair.com/"),hosts:["compensair"]},
 ekta:{url:approvedDiscoveryHref("https://ektatraveling.com/"),hosts:["ektatraveling"]},
 yesim:{url:approvedDiscoveryHref("https://yesim.app/"),hosts:["yesim"]},
 welcome:{url:approvedDiscoveryHref("https://welcomepickups.com/"),hosts:["welcomepickups","welcome-pickups"]},
 gettransfer:{url:approvedDiscoveryHref("https://gettransfer.com/"),hosts:["gettransfer"]},
 radical:{url:approvedDiscoveryHref("https://radicalstorage.com/"),hosts:["radicalstorage"]},
 klook:{url:approvedDiscoveryHref("https://www.klook.com/deals/"),hosts:["klook"]},
 wegotrip:{url:approvedDiscoveryHref("https://wegotrip.com/"),hosts:["wegotrip"]},
 gocity:{url:approvedDiscoveryHref("https://gocity.com/"),hosts:["gocity"]},
 kkday:{url:approvedDiscoveryHref("https://www.kkday.com/"),hosts:["kkday"]},
 kiwitaxi:{url:approvedDiscoveryHref("https://kiwitaxi.com/"),hosts:["kiwitaxi"]},
 intui:{url:approvedDiscoveryHref("https://www.intui.travel/"),hosts:["intui","intuitravel"]},
 qeeq:{url:approvedDiscoveryHref("https://www.qeeq.com/"),hosts:["qeeq"]},
 localrent:{url:approvedDiscoveryHref("https://localrent.com/"),hosts:["localrent"]},
 tiqets:{url:approvedDiscoveryHref("https://www.tiqets.com/"),hosts:["tiqets"]},
 "klook-stays":{url:approvedDiscoveryHref("https://www.klook.com/destination/c178-goa/3-hotel/"),hosts:["klook"]},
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
const paths = new Map<string,string>(flightPartnerPrograms.map(p=>[p.slug,p.destination]));
paths.set("klook","/api/travel/klook-deals");
paths.set("nuitee","/app/hotels");
paths.set("12go","/go/transport");
paths.set("getyourguide","/tours");
function readOffers(config: string | undefined, now: number) {
  let configured: unknown = [];
  if (config && config.length <= 12_000) {
    try { configured = JSON.parse(config); } catch { /* Use the reviewed in-repo offers. */ }
  }
  const rows: unknown[] = [
    ...(Array.isArray(configured) ? configured.slice(0, 40) : []),
    
  ];
  const seen = new Set<string>();
  const text = (value: unknown, max: number): value is string =>
    typeof value === "string" && !!value.trim() && value.length <= max && !/[\x00-\x1F\x7F]/.test(value);
  return rows.flatMap(row => {
    if (!row || typeof row !== "object") return [];
    const { id, provider, code, title, discountLabel, conditions, approvedAtUtc, expiresAtUtc } = row as Record<string, unknown>;
    const href = typeof provider === "string" ? paths.get(provider) : undefined;
    const expires = typeof expiresAtUtc === "string" ? Date.parse(expiresAtUtc) : NaN;
    if (!href || !text(id, 40) || !/^[a-z0-9-]+$/.test(id) || seen.has(id) || !text(code, 32) || !/^[-A-Z0-9]{3,32}$/.test(code) ||
        !text(title, 100) || !text(discountLabel, 60) || !text(conditions, 240) ||
        !(typeof approvedAtUtc === "string" && Date.parse(approvedAtUtc) <= now && now < expires)) return [];
    seen.add(id);
    return [{ id, provider, title, discountLabel, conditions, code, expiresAtUtc: new Date(expires).toISOString(), href }];
  }).slice(0, 12);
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
 const configured=readOffers(process.env.GTH_APPROVED_PARTNER_OFFERS_JSON,now).flatMap(p=>{const card=cards.find(c=>c.id===p.provider);return card?[{...card,id:"configured-"+p.id,title:p.title,description:p.discountLabel+" · "+p.conditions,href:p.href,kind:"promo_code" as const,tracking:"approved_link" as const,code:p.code,expiresAt:p.expiresAtUtc}]:[];});
 const allPromos:DealCard[]=[...configured,...promos];
 const expires=allPromos.reduce((min,p)=>Math.min(min,Math.floor((Date.parse(p.expiresAt??"")-now)/1000)-1),43200);
 const ttl=Math.max(1,Math.min(expires,apiLinks===candidates.length?43200:300));
 return {payload:{offers:[...allPromos,...interleaveDeals(cards)],source:apiLinks===0?"approved_config":apiLinks===candidates.length?"partner_links_api":"mixed",updatedAt:new Date(now).toISOString(),apiLinks},ttl};
}
