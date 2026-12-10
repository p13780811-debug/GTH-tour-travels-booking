import {travelPublicConfig} from "../src/lib/supabase/travel-public-config.ts";
import {hotelContentScope,parseNuiteeHotels} from "../src/lib/travel/nuitee-hotel-content-core.ts";
const DAY=86400000,WEEK=7*DAY,STATE="hotel-catalog-state",PREFIX="hotel-catalog:";
export class SecondaryHotelCatalog{
 constructor(store,env,fetcher=fetch){this.store=store;this.env=env;this.fetcher=fetcher;this.pending=null;}
 enabled(){return this.env.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED==="true";}
 async schedule(at){try{const previous=await this.store.getAlarm();if(previous===null||previous<=Date.now()||previous>at)await this.store.setAlarm(at);}catch{/* A later cache read can retry. */}}
 async refresh(){
  if(!this.enabled())return;
  if(this.pending)return this.pending;
  this.pending=(async()=>{
   const now=Date.now(),previous=await this.store.get(STATE);
   if(previous?.nextAt>now){await this.schedule(previous.nextAt);return;}
   try{
    // Explicit secondary configuration only: never use Core or a supplier key.
    const cfg=travelPublicConfig(this.env);
    if(!cfg.url||!cfg.key||cfg.url===this.env.NEXT_PUBLIC_SUPABASE_URL)throw Error("Secondary catalog unavailable");
    const url=new URL("/rest/v1/gth_hotel_content_snapshots",cfg.url);
    url.search=new URLSearchParams({select:"country_code,city_key,city,profiles,checked_at",order:"country_code.asc,city_key.asc",limit:"151"}).toString();
    const headers={apikey:cfg.key,Accept:"application/json"};
    if(!cfg.key.startsWith("sb_publishable_"))headers.Authorization="Bearer "+cfg.key;
    const res=await this.fetcher(url,{headers,redirect:"error",signal:AbortSignal.timeout(5000)});
    if(!res.ok||Number(res.headers.get("content-length")||0)>2000000)throw Error("Catalog unavailable");
    const body=await res.text();if(body.length>2000000)throw Error("Catalog too large");
    const rows=JSON.parse(body);if(!Array.isArray(rows)||rows.length>150)throw Error("Invalid catalog");
    const entries=new Map();
    for(const row of rows){
     const scope=hotelContentScope(row.country_code,row.city,1),checkedAt=Date.parse(row.checked_at);
     if(!scope.city||row.city_key!==scope.city.toLocaleLowerCase("en")||!Number.isFinite(checkedAt)||checkedAt>now||!Array.isArray(row.profiles)||row.profiles.length>24)throw Error("Invalid catalog row");
     const {items}=parseNuiteeHotels({data:row.profiles.map(p=>({...p,main_photo:p.image}))},scope.country,scope.city);
     const photos=new Set(),valid=items.filter(p=>{if(!/^lp[0-9a-f]{5,32}$/.test(p.id)||!p.image||/placeholder|no[-_]?image|default[-_]?hotel/i.test(p.image))return false;const u=new URL(p.image),identity=u.origin+u.pathname;if(photos.has(identity))return false;photos.add(identity);return true;});
     const key=PREFIX+scope.key;if(entries.has(key)||!valid.length)throw Error("Invalid catalog identities");
     entries.set(key,{checkedAt,page:{items:valid,hasMore:false}});
    }
    // A complete successful batch replaces the prior catalog, not supplier budget counters.
    const nextAt=now+(entries.size?WEEK:DAY);
    await this.store.transaction(async tx=>{
     for(const key of previous?.keys||[])if(!entries.has(key))await tx.delete(key);
     for(const [key,value] of entries)await tx.put(key,value);
     await tx.put(STATE,{keys:[...entries.keys()],nextAt});
    });
    await this.schedule(nextAt);
   }catch{
    const nextAt=now+DAY;
    await this.store.put(STATE,{keys:previous?.keys||[],nextAt});
    await this.schedule(nextAt);
   }
  })();
  try{await this.pending;}finally{this.pending=null;}
 }
 async read(scope){
  if(!this.enabled()||scope.page!==1||!scope.city)return null;
  await this.refresh();
  return await this.store.get(PREFIX+scope.key)||null;
 }
 async alarm(){if(this.enabled())await this.refresh();}
}
