import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import ts from "typescript";
function load(file,env={}){
 const cache=new Map();
 function module(file){
  if(cache.has(file))return cache.get(file);
  const exports={};cache.set(file,exports);
  const code=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{exports,require:specifier=>specifier==="server-only"?{}:module(path.resolve(path.dirname(file),specifier+".ts")),URL,URLSearchParams,Date,AbortSignal,Response,Request,process:{env},fetch:()=>{throw Error("Unexpected network")}}, {timeout:1500});
  return exports;
 }
 return module(path.resolve(file));
}
const env={TRAVELPAYOUTS_TOKEN:"test-only-token",TRAVELPAYOUTS_MARKER:"123",TRAVELPAYOUTS_TRS:"456"};
test("static fallback spans all requested verticals, no fabricated codes, no network",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts");
 const {payload,ttl}=await loadDeals();
 assert.equal(payload.source,"approved_config");assert.equal(payload.apiLinks,0);assert.equal(ttl,300);
 assert.equal(payload.offers.length,29);
 for(const category of ["Flights","Hotels","Trains & buses","Tours & experiences","Transfers"])assert.ok(payload.offers.some(x=>x.category===category));
 assert.ok(payload.offers.every(x=>x.kind==="partner_search"&&!x.code));
 assert.ok(payload.offers.every(x=>x.id!=="ekta"&&!x.href.toLowerCase().includes("ekta"+"traveling")));
});
test("official API batches, credentials server-side, unsafe and unassociated URLs rejected",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts",env);
 const calls=[];
 const {payload,ttl}=await loadDeals(Date.now(),async(url,init)=>{
  calls.push({url,init});
  const body=JSON.parse(init.body);
  return Response.json({code:"success",result:{marker:123,trs:456,links:body.links.map(x=>({url:x.url,code:"success",partner_url:x.url.includes("aviasales")?"https://aviasales.tp.st/abc123":"https://evil.example/abc123"}))}});
 });
 assert.equal(calls.length,2);
 assert.ok(calls.every(x=>x.url==="https://api.travelpayouts.com/links/v1/create"&&JSON.parse(x.init.body).links.length<=10&&x.init.headers["X-Access-Token"]===env.TRAVELPAYOUTS_TOKEN));
 assert.equal(payload.apiLinks,1);assert.equal(payload.source,"mixed");assert.equal(ttl,300);
 assert.ok(!JSON.stringify(payload).includes("test-only-token"));assert.ok(!JSON.stringify(payload).includes("evil.example"));
});
test("complete link refresh uses 12h TTL; upstream errors preserve same fallback",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts",env);
 const ok=await loadDeals(Date.now(),async(url,init)=>Response.json({code:"success",result:{marker:123,trs:456,links:JSON.parse(init.body).links.map(x=>({url:x.url,code:"success",partner_url:"https://tpo.lv/abc123"}))}}));
 assert.equal(ok.ttl,43200);assert.equal(ok.payload.apiLinks,17);
 const failed=await loadDeals(Date.now(),async()=>{throw Error("offline");});
 assert.equal(failed.payload.source,"approved_config");assert.equal(failed.payload.offers.length,29);
});
test("fixed cache key rejects arbitrary parameters and private request headers",()=>{
 const {publicReadCacheKey}=load("src/lib/security/public-edge-cache.ts");
 assert.equal(publicReadCacheKey(new Request("https://example.com/api/deals")).policy.ttl,43200);
 assert.equal(publicReadCacheKey(new Request("https://example.com/api/deals?url=evil")),null);
 assert.equal(publicReadCacheKey(new Request("https://example.com/api/deals",{headers:{cookie:"test"}})),null);
});

test("direct Trip.com links retain owner-supplied attribution and remain distinct from Travelpayouts",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts");
 const {payload}=await loadDeals();
 const cards=payload.offers.filter(x=>x.partner==="Trip.com");
 assert.equal(cards.length,9);
 for(const card of cards){
  const url=new URL(card.href);
  assert.ok(["www.trip.com","uk.trip.com"].includes(url.hostname));
  assert.equal(url.searchParams.get("Allianceid"),"11527727");
  assert.equal(url.searchParams.get("SID"),"337245420");
  assert.equal(card.tracking,"approved_link");
  assert.equal(card.kind,"partner_search");
  if(card.id==="trip-flights")assert.equal(url.searchParams.get("trip_sub3"),"D21684518");
  else if(!card.id.startsWith("trip-campaign")&&!["trip-uk-rail","trip-swiss-pass"].includes(card.id))assert.equal(url.searchParams.get("trip_sub3"),"D21684595");
 }
});

test("four fixed Trip.com widget sources preserve exact attribution and avoid clipping",()=>{
 const {tripWidgets,defaultTripWidget,tripWidgetFits}=load("src/lib/travel/trip-affiliate-widgets.ts");
 const dimensions={DB21695102:[728,90],S21695214:[900,200],SB21695284:[300,250],HS21695543:[1200,1200]};
 assert.equal(Object.keys(tripWidgets).length,4);
 for(const w of Object.values(tripWidgets)){
  assert.deepEqual([w.width,w.height],dimensions[w.id]);
  assert.equal(w.src,"https://www.trip.com/partners/ad/"+w.id+"?Allianceid=11527727&SID=337245420&trip_sub1=");
 }
 assert.equal(defaultTripWidget(299),null);
 assert.equal(defaultTripWidget(330),"compact");
 assert.equal(defaultTripWidget(728),"banner");
 assert.equal(defaultTripWidget(1200),"banner");
 assert.equal(tripWidgetFits("large",1199),false);
 assert.equal(tripWidgetFits("large",1200),true);
 assert.equal(tripWidgetFits("unknown",1440),false);
 const ui=fs.readFileSync("src/components/travel/TripAffiliateWidgets.tsx","utf8");
 assert.ok(ui.includes("src={widget.src}"));
 assert.ok(ui.includes('loading="lazy"'));
 assert.ok(!ui.includes("dangerouslySetInnerHTML"));
});

test("public cinematic homepage remains isolated from partner deals and widgets",()=>{
 const home=fs.readFileSync("src/components/home/FlagshipHome.tsx","utf8");
 assert.doesNotMatch(home,/PartnerDeals|TripAffiliateWidgets|MarketplaceSearch|MarketplaceDeals|MarketplaceServices/);
 assert.match(home,/id="pillars"/);
 assert.match(fs.readFileSync("src/components/mobile/MobileAppDashboard.tsx","utf8"),/<PartnerDeals/);
 assert.match(fs.readFileSync("src/app/travel/deals/page.tsx","utf8"),/<MarketplaceDeals wall\/>/);
 assert.match(fs.readFileSync("src/components/mobile/MarketplaceDeals.tsx","utf8"),/<TripAffiliateWidgets tools=\{wall\}\/>/);
});

test("approved configured promo codes survive consolidation and reject expired or unrecognized providers",async()=>{const now=Date.parse("2026-11-30T12:00:00Z");const valid={id:"test-approved",provider:"klook",code:"TEST123",title:"Test fixture",discountLabel:"Fixture discount",conditions:"Fixture only",approvedAtUtc:"2026-11-29T00:00:00Z",expiresAtUtc:"2026-12-01T00:00:00Z"};const {loadDeals}=load("src/lib/travel/deals-feed.ts",{GTH_APPROVED_PARTNER_OFFERS_JSON:JSON.stringify([valid,{...valid,id:"unknown",provider:"evil"},{...valid,id:"expired",expiresAtUtc:"2026-11-29T00:00:00Z"}])});const {payload}=await loadDeals(now);assert.equal(payload.offers.filter(x=>x.id.startsWith("configured-")).length,1);assert.equal(payload.offers.find(x=>x.id==="configured-test-approved").code,"TEST123");});
