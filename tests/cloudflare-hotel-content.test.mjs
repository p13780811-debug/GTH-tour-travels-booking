import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";
const bounds=load("src/lib/travel/hotel-geo-bounds.ts");
let now=Date.parse("2026-11-27T00:00:00Z");
class Clock extends Date{static now(){return now;}}
class Storage{
 constructor(){this.data=new Map();this.queue=Promise.resolve();this.alarm=null;}
 async get(k){return this.data.get(k);}
 async put(k,v){this.data.set(k,structuredClone(v));}
 async delete(keys){for(const k of Array.isArray(keys)?keys:[keys])this.data.delete(k);}
 async transaction(fn){const result=this.queue.then(()=>fn(this));this.queue=result.catch(()=>{});return result;}
 async getAlarm(){return this.alarm;}
 async setAlarm(v){this.alarm=v;}
 async list({prefix,limit,startAfter}){return new Map([...this.data].filter(([k])=>k.startsWith(prefix)&&(!startAfter||k>startAfter)).sort(([a],[b])=>a.localeCompare(b)).slice(0,limit));}
}
const profile=(city,country,id)=>({id,name:"Fixture hotel "+id,city,country,main_photo:"https://images.example.com/hotel.jpg",stars:4});
function fixture({storage=new Storage(),runtime={VERCEL_ENV:"production",NUITEE_PRODUCTION_API_KEY:"fixture-only"},fail=false}={}){
 const calls=[];
 const core=load("src/lib/travel/nuitee-hotel-content-core.ts",{"./hotel-geo-bounds":bounds},{fetch:async(url,init)=>{const u=new URL(url);calls.push(u);assert.equal(u.pathname,"/v3.0/data/hotels");assert.equal(init.method,"GET");assert.equal(init.redirect,"manual");assert.equal(init.headers["X-API-Key"],"fixture-only");if(fail)return new Response(null,{status:503});return Response.json({data:[profile(u.searchParams.get("cityName")||"Kolkata",u.searchParams.get("countryCode"),"lp12345")]});}});
 const snapshot=load("src/lib/travel/hotel-preview-snapshot.ts",{},{Date:Clock});
 const {HotelContentCache}=load("scripts/cloudflare-hotel-content.mjs",{"cloudflare:workers":{DurableObject:class{}},"../src/lib/travel/nuitee-hotel-content-core.ts":core,"../src/lib/travel/hotel-preview-snapshot.ts":snapshot},{Date:Clock});
 return {object:new HotelContentCache({storage},runtime),calls,storage,core};
}
const req=(city="Kolkata",country="IN",page="1")=>new Request("https://hotel-content.internal/profiles?"+new URLSearchParams({country,city,page}));
test("concurrent reads and durable warm cache never burn additional supplier calls, including after eviction",async()=>{
 now=Date.parse("2026-11-27T00:00:00Z");
 const a=fixture();const results=await Promise.all(Array.from({length:40},()=>a.object.fetch(req())));
 assert.equal(a.calls.length,1);for(const res of results){assert.equal(res.status,200);const body=await res.json();assert.equal(body.items[0].city,"Kolkata");assert.equal(body.items[0].image,"https://images.example.com/hotel.jpg");assert.equal(body.stale,false);}
 const b=fixture({storage:a.storage});assert.equal((await b.object.fetch(req("kolkata"))).status,200);assert.equal(b.calls.length,0);
});
test("persistent shared guard rejects the eleventh cold scope within a minute, even after restart",async()=>{
 now=Date.parse("2026-11-27T01:00:00Z");const a=fixture();
 const responses=await Promise.all(Array.from({length:12},(_,i)=>a.object.fetch(req("City "+i))));
 assert.equal(responses.filter(r=>r.status===200).length,10);assert.equal(a.calls.length,10);
 const b=fixture({storage:a.storage});assert.equal((await b.object.fetch(req("Other city"))).status,503);assert.equal(b.calls.length,0);
 now+=60001;assert.equal((await b.object.fetch(req("Next city"))).status,200);assert.equal(b.calls.length,1);
});
test("daily budget remains persistent and stale real content survives denied refresh",async()=>{
 now=Date.parse("2026-11-27T02:00:00Z");const a=fixture();await a.object.fetch(req());now+=86400001;
 await a.storage.put("budget",{minute:1,minuteUntil:now+60000,day:200,dayUntil:now+86400000});
 const b=fixture({storage:a.storage});const res=await b.object.fetch(req());assert.equal(res.status,200);assert.equal((await res.json()).stale,true);assert.equal(b.calls.length,0);
 assert.equal((await b.object.fetch(req("Mumbai"))).status,503);
 now+=7*86400000;await b.object.alarm();assert.equal(await a.storage.get("profile:"+JSON.stringify(["IN","kolkata",1])),undefined);
});
test("invalid scopes, missing credentials and protected preview fail closed; no direct supplier calls",async()=>{
 now=Date.parse("2026-11-27T03:00:00Z");const a=fixture();
 for(const path of ["/places","/profiles?country=IN&city=Kolkata&page=1&placeId=x","/profiles?country=IN&city=Kolkata&page=101","/profiles?country=IN&country=US&page=1","/profiles?country=IN&city=%3Cscript%3E&page=1"])assert.equal((await a.object.fetch(new Request("https://hotel-content.internal"+path))).status,400);
 assert.equal(a.calls.length,0);
 for(const runtime of [{VERCEL_ENV:"production"},{VERCEL_ENV:"preview",NUITEE_PRODUCTION_API_KEY:"fixture-only"}]){const b=fixture({runtime});assert.equal((await b.object.fetch(req())).status,503);assert.equal(b.calls.length,0);}
});
test("Cloudflare Next reader shares the binding for destination cards and hotel feeds, never falls through to Redis",async()=>{
 const a=fixture();let guard=0;const binding={idFromName(n){assert.equal(n,"global-hotel-content-v1");return n;},get(){return a.object;}};
 function reader(env){return load("src/lib/travel/nuitee-free-hotels.ts",{"server-only":{},"next/cache":{unstable_cache(){throw Error("Must not use Next cache in Cloudflare");}},"./nuitee-read-budget":{reserveNuiteeRefresh:async()=>{guard++;}},"./secondary-hotel-catalog":{getSecondaryHotelSnapshot:async()=>null},"./hotel-preview-snapshot":load("src/lib/travel/hotel-preview-snapshot.ts",{},{Date:Clock}),"./nuitee-hotel-content-core":a.core},{process:{env:{GTH_CLOUDFLARE_INGRESS:"1"}},globalThis:{[Symbol.for("__cloudflare-context__")]:{env}}});}
 const api=reader({GTH_CLOUDFLARE_INGRESS:"1",GTH_HOTEL_CONTENT:binding});assert.equal((await api.getFreeHotelProfiles("IN","Kolkata",1)).items[0].id,"lp12345");
 await api.getFreeHotelProfiles("IN","Kolkata",1);assert.equal(a.calls.length,1);
 await assert.rejects(reader({GTH_CLOUDFLARE_INGRESS:"1"}).getFreeHotelProfiles("IN","Kolkata",1));assert.equal(guard,0);
});

import {hotelGeoRequest} from "../scripts/cloudflare-hotel-geo.mjs";
test("Cloudflare hotel discovery trusts edge geo only, retains explicit URL and strips spoofed geo",()=>{
 const spoof={"x-vercel-ip-country":"GB","x-vercel-ip-city":"London","x-vercel-ip-latitude":"51","x-vercel-ip-longitude":"0"};
 const req=new Request("https://www.gthproglobal.com/api/hotels/discovery?country=IN&city=Kolkata",{headers:spoof});
 Object.defineProperty(req,"cf",{value:{country:"IN",city:"Kolkata",latitude:"22.57",longitude:"88.36"}});
 const mapped=hotelGeoRequest(req);assert.equal(mapped.url,req.url);
 assert.equal(mapped.headers.get("x-vercel-ip-country"),"IN");
 assert.equal(mapped.headers.get("x-vercel-ip-city"),"Kolkata");
 assert.equal(mapped.headers.get("x-vercel-ip-latitude"),"22.57");
 assert.equal(mapped.headers.get("x-vercel-ip-longitude"),"88.36");
 const absent=hotelGeoRequest(new Request(req.url,{headers:spoof}));
 for(const name of Object.keys(spoof))assert.equal(absent.headers.get(name),null);
 const invalid=new Request(req.url,{headers:spoof});
 Object.defineProperty(invalid,"cf",{value:{country:"IN",city:"<script>",latitude:"Infinity",longitude:"88"}});
 const cleaned=hotelGeoRequest(invalid);
 assert.equal(cleaned.headers.get("x-vercel-ip-city"),null);
 assert.equal(cleaned.headers.get("x-vercel-ip-latitude"),null);
 assert.equal(cleaned.headers.get("x-vercel-ip-longitude"),null);
});

test("dated preview snapshot renders real scoped cards without supplier refresh or budget mutation",async()=>{now=Date.parse("2026-11-30T12:00:00Z");const a=fixture({runtime:{VERCEL_ENV:"preview"}});const res=await a.object.fetch(req());assert.equal(res.status,200);assert.equal((await res.json()).items.length,4);assert.equal(a.calls.length,0);assert.equal(await a.storage.get("budget"),undefined);assert.equal((await a.object.fetch(req("Mumbai"))).status,503);now=Date.parse("2026-12-07T00:00:00Z");assert.equal((await a.object.fetch(req())).status,503);});


test("flight-only cache reads never refill or reserve on cold, stale, expired or exhausted scopes",async()=>{
 now=Date.parse("2026-11-27T04:00:00Z");const a=fixture();
 const flightReq=()=>new Request("https://hotel-content.internal/profiles?country=IN&city=Kolkata&page=1&cacheOnly=1");
 const cold=await a.object.fetch(flightReq());assert.equal(cold.status,200);assert.equal((await cold.json()).items.length,0);assert.equal(a.calls.length,0);assert.equal(await a.storage.get("budget"),undefined);
 await a.object.fetch(req());assert.equal(a.calls.length,1);const budget=await a.storage.get("budget");
 now+=2*86400000;const stale=await a.object.fetch(flightReq());assert.equal((await stale.json()).items.length,1);assert.equal(a.calls.length,1);assert.deepEqual(await a.storage.get("budget"),budget);
 now+=7*86400000;const expired=await a.object.fetch(flightReq());assert.equal((await expired.json()).items.length,0);assert.equal(a.calls.length,1);assert.deepEqual(await a.storage.get("budget"),budget);
});

test("content parser preserves supplier property classification without guessing missing types",()=>{
 const core=load("src/lib/travel/nuitee-hotel-content-core.ts",{"./hotel-geo-bounds":bounds});
 const result=core.parseNuiteeHotels({data:[{...profile("Kolkata","IN","lp12345"),hotelTypeId:206},{...profile("Kolkata","IN","lp12346"),hotelTypeId:"204"},profile("Kolkata","IN","lp12347")]},"IN","Kolkata");
 assert.equal(result.items[0].hotelTypeId,206);assert.equal(result.items[1].hotelTypeId,undefined);assert.equal(result.items[2].hotelTypeId,undefined);
});

test("actual secondary snapshot is exact-country/city scoped and expires at its real checked timestamp",()=>{
 const api=load("src/lib/travel/hotel-preview-snapshot.ts");
 const at=Date.parse("2026-12-15T00:00:00Z");
 for(const [city,country] of [["Mumbai","IN"],["Kolkata","IN"],["Dubai","AE"],["Tokyo","JP"],["London","GB"]]){
  const scope={country,city,page:1},page=api.reviewedSecondaryHotelSnapshot(scope,at);assert.equal(page.items.length,8);assert.ok(page.items.every(x=>x.city===city&&x.country===country&&/^lp[0-9a-f]{5,32}$/.test(x.id)&&x.image.startsWith("https://")));assert.equal(new Set(page.items.map(x=>x.image)).size,8);assert.equal(api.reviewedSecondaryHotelSnapshot({...scope,country:"ZZ"},at),null);assert.equal(api.reviewedSecondaryHotelSnapshot(scope,Date.parse("2026-12-20T00:00:00Z")),null);
 }
});
test("cached marketplace recovers actual snapshot when secondary read fails without supplier refresh",async()=>{
 class SnapshotClock extends Date{static now(){return Date.parse("2026-12-15T00:00:00Z");}}
 const core=load("src/lib/travel/nuitee-hotel-content-core.ts",{"./hotel-geo-bounds":bounds});
 const snapshot=load("src/lib/travel/hotel-preview-snapshot.ts",{},{Date:SnapshotClock});
 const reader=load("src/lib/travel/nuitee-free-hotels.ts",{"server-only":{},"next/cache":{unstable_cache(){throw Error("No Next cache");}},"./nuitee-read-budget":{reserveNuiteeRefresh:async()=>{throw Error("No supplier call allowed");}},"./secondary-hotel-catalog":{getSecondaryHotelSnapshot:async()=>{throw Error("Temporary database read failure");}},"./hotel-preview-snapshot":snapshot,"./nuitee-hotel-content-core":core},{process:{env:{GTH_CLOUDFLARE_INGRESS:"1"}}});
 assert.equal((await reader.getCachedFlightHotelProfiles("IN","Mumbai")).items.length,8);
 await assert.rejects(reader.getCachedFlightHotelProfiles("US","Mumbai"));
});
