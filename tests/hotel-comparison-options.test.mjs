import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const env={};
function load(path,requires={}){
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(read(path),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText,{
  module:mod,exports:mod.exports,URL,URLSearchParams,Request,Response,Date,atob,btoa,process:{env},
  require:name=>{if(name in requires)return requires[name];throw Error("Unexpected dependency "+name);}
 },{timeout:2000});
 return mod.exports;
}
const whiteLabel=load("src/lib/travel/hotel-whitelabel.ts");
const router=load("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":whiteLabel});
const reviewed=load("src/lib/travel/hotel-reviewed-destinations.ts",{"./hotel-routing":router});
const providers=load("src/lib/router/providerRegistry.ts",{"server-only":{},"../travel/hotel-whitelabel":whiteLabel});
const partner=load("src/lib/travel/partner-search.ts");
const klook=load("src/lib/travel/klook-hotel-search.ts",{"./partner-search":partner,"./hotel-routing":router});
const preferences=load("src/lib/router/edgeGeoAutoDetect.ts",{"server-only":{},"./deepLinkFactory":{},"./cityContext":{}});
const countries=load("src/lib/tender/localization.ts",{"server-only":{},"next/headers":{}});
const options=load("src/lib/travel/hotel-comparison.ts",{
 "server-only":{},"../router/providerRegistry":providers,"../router/edgeGeoAutoDetect":preferences,
 "../tender/localization":countries,"./hotel-currency":load("src/lib/travel/hotel-currency.ts"),
 "./hotel-routing":router,"./hotel-reviewed-destinations":reviewed,"./hotel-whitelabel":whiteLabel,"./klook-hotel-search":klook
});
const api=load("src/app/api/hotels/options/route.ts",{"@/lib/travel/hotel-comparison":options});
const now=new Date("2026-12-04T12:00:00Z");
const search=value=>options.hotelComparisonOptions(new URLSearchParams(value),now);
const ids=value=>Array.from(value||[],item=>item.id);
const affiliateFixture=new URL("/click-123456-987654","https://affiliate.test");
affiliateFixture.hostname=providers.PROVIDER_REGISTRY.hopegoo.allowedHosts[0];

test("Tokyo returns primary, exact city hotel category, followed by explicitly generic eligible market",()=>{
 env.GTH_HOPEGOO_AFFILIATE_URL=affiliateFixture.href;
 try{
  const result=search({city:"Tokyo",country:"JP",currency:"GBP",checkin:"2026-12-08",checkout:"2026-12-11",adults:"3",rooms:"2"});
  assert.deepEqual(ids(result),["primary","city-network","market-network"]);
  const [primary,city,market]=result;
  const handoff=new URL(primary.href);
  assert.equal(primary.capability,"city-search");
  assert.equal(primary.carriesStay,true);
  assert.equal(handoff.hostname,"hotel.gthproglobal.com");
  assert.equal(handoff.pathname,"/hotels");
  assert.equal(handoff.searchParams.get("checkin"),"2026-12-08");
  assert.equal(handoff.searchParams.get("checkout"),"2026-12-11");
  assert.equal(handoff.searchParams.get("currency"),"GBP");
  assert.deepEqual(JSON.parse(atob(handoff.searchParams.get("occupancies"))).map(x=>x.adults),[2,1]);
  const destination=new URL(new URL(city.href).searchParams.get("u"));
  assert.equal(destination.hostname,"www.klook.com");
  assert.equal(destination.pathname,"/destination/c28-tokyo/3-hotel/");
  assert.equal(destination.searchParams.size,0);
  assert.equal(city.carriesStay,false);
  assert.equal(market.capability,"hosted-market-search");
  assert.equal(market.href,affiliateFixture.href);
  assert.equal(market.carriesStay,false);
 }finally{delete env.GTH_HOPEGOO_AFFILIATE_URL;}
});
test("unconfigured, invalid, ineligible and cross-country options fail closed",()=>{
 const singapore={city:"Singapore",country:"SG"};
 assert.deepEqual(ids(search(singapore)),["primary","city-network"]);
 const notVerified=new URL(affiliateFixture.href);notVerified.hostname+=".invalid";
 env.GTH_HOPEGOO_AFFILIATE_URL=notVerified.href;
 try{assert.deepEqual(ids(search(singapore)),["primary","city-network"]);}
 finally{delete env.GTH_HOPEGOO_AFFILIATE_URL;}
 env.NEXT_PUBLIC_HOPEGOO_AFFILIATE_URL=affiliateFixture.href;
 try{
  assert.deepEqual(ids(search(singapore)),["primary","city-network","market-network"]);
  assert.deepEqual(ids(search({city:"Tokyo",country:"IN"})),["primary"]);
  assert.deepEqual(ids(search({city:"Lyon",country:"FR"})),["primary"]);
 }finally{delete env.NEXT_PUBLIC_HOPEGOO_AFFILIATE_URL;}
});
test("unmapped Kolkata does not fake a GTH provider match, exact hotel category remains available",()=>{
 const result=search({city:"Kolkata",country:"IN"});
 assert.deepEqual(ids(result),["primary","city-network"]);
 assert.equal(result[0].capability,"destination-picker");
 const first=new URL(result[0].href);
 assert.equal(first.pathname,"/");
 assert.equal(first.searchParams.has("placeId"),false);
 assert.equal(first.searchParams.get("currency"),"INR");
 const destination=new URL(new URL(result[1].href).searchParams.get("u"));
 assert.equal(destination.pathname,"/destination/c271-kolkata/3-hotel/");
});
test("encoded occupancy keeps child ages only on the supported primary handoff",()=>{
 const party=[{adults:2,children:[7]},{adults:1,children:[3,10]}];
 const result=search({city:"Tokyo",country:"JP",checkin:"2026-12-08",checkout:"2026-12-09",occupancies:btoa(JSON.stringify(party))});
 const route=new URL(result[0].href);
 assert.deepEqual(JSON.parse(atob(route.searchParams.get("occupancies"))),party);
 assert.equal(new URL(new URL(result[1].href).searchParams.get("u")).searchParams.has("occupancies"),false);
});
test("no duplicates, unknown fields, fake supplier identifiers, malformed details or dates",()=>{
 for(const raw of [
  "city=Tokyo&city=Goa&country=JP","city=Tokyo&country=XX","city=Tokyo&country=JP&currency=XXX",
  "city=Tokyo&country=JP&checkin=2026-12-08","city=Tokyo&country=JP&checkin=2026-02-31&checkout=2026-03-02",
  "city=Tokyo&country=JP&rooms=3&adults=1","city=Tokyo&country=JP&occupancies=invalid",
  "city=Tokyo&country=JP&placeId=bogus","city=Tokyo&country=JP&next=other"
 ])assert.equal(search(raw),null,raw);
});
test("options JSON is private no-store, with no availability or price fields; both shells mount selector",async()=>{
 const reply=api.GET(new Request("https://gth.test/api/hotels/options?city=Tokyo&country=JP"));
 assert.equal(reply.status,200);
 assert.equal(reply.headers.get("cache-control"),"private, no-store");
 const result=await reply.json();
 assert.deepEqual(Object.keys(result),["options"]);
 assert.ok(result.options.every(option=>Object.keys(option).sort().join(",")==="capability,carriesStay,href,id"));
 const rejected=api.GET(new Request("https://gth.test/api/hotels/options?city=Tokyo&country=JP&country=IN"));
 assert.equal(rejected.status,400);
 assert.match(rejected.headers.get("cache-control"),/no-store/);
 assert.match(read("src/app/hotels/page.tsx"),/<HotelBookingExperience[^>]*directHandoff><HotelOptionSelector[^>]*embedded\/><\/HotelBookingExperience>/);
 const app=read("src/app/app/hotels/page.tsx");
 assert.match(app,/force-static/);
 assert.match(app,/<HotelWorkspace\/>/);
 assert.match(read("src/app/hotels/page.tsx"),/<HotelOptionSelector/);
 assert.match(read("src/components/hotel/HotelOptionSelector.tsx"),/not live prices or room availability/);
});

test("reviewed Dubai city prediction extends the existing static primary handoff without losing dates, rooms, child ages or currency",()=>{
 const party=[{adults:2,children:[6]},{adults:1,children:[]}];
 const intent={city:"Dubai",country:"AE",checkin:"2026-12-16",checkout:"2026-12-19",currency:"GBP",occupancies:btoa(JSON.stringify(party))};
 const result=search(intent);
 assert.equal(result[0].capability,"city-search");
 const target=new URL(result[0].href);
 assert.equal(target.protocol,"https:");assert.equal(target.hostname,"hotel.gthproglobal.com");assert.equal(target.pathname,"/hotels");assert.equal(target.username,"");assert.equal(target.password,"");
 assert.equal(target.searchParams.get("placeId"),"ChIJRcbZaklDXz4RYlEphFBu5r0");
 assert.equal(target.searchParams.get("language"),"en");assert.equal(target.searchParams.get("currency"),"GBP");
 assert.equal(target.searchParams.get("checkin"),intent.checkin);assert.equal(target.searchParams.get("checkout"),intent.checkout);
 assert.equal(target.searchParams.get("adults"),"3");assert.equal(target.searchParams.get("rooms"),"2");
 assert.deepEqual(JSON.parse(atob(target.searchParams.get("occupancies"))),party);
 for(const [city,country] of [["Dubai","IN"],["Dubai Islands","AE"],["Dubai International Airport","AE"],["Kolkata","IN"]]){
  const result=search({...intent,city,country});
  assert.equal(result[0].capability,"destination-picker");
  assert.equal(new URL(result[0].href).searchParams.has("placeId"),false);
 }
 assert.equal(search({...intent,placeId:"arbitrary"}),null);
 assert.equal(search({...intent,checkout:"2026-12-15"}),null);
 const source=read("src/lib/travel/hotel-comparison.ts");
 assert.doesNotMatch(source,/\bfetch\s*\(|NUITEE_PRODUCTION_API_KEY|supabase|sdk\.umd\.js/i);
});

test("explicit marketplace catalogue routes all 36 reviewed destinations directly, without changing legacy links",()=>{
 const party=[{adults:2,children:[6]},{adults:1,children:[]}];
 for(const [city,country,placeId] of reviewed.HOTEL_DESTINATIONS){
  const result=search({city,country,catalogue:"1",checkin:"2026-12-17",checkout:"2026-12-18",currency:"INR",occupancies:btoa(JSON.stringify(party))});
  assert.ok(result,city);
  assert.equal(result[0].capability,"city-search",city);
  const target=new URL(result[0].href);
  assert.equal(target.origin,whiteLabel.HOTEL_BOOKING_ORIGIN);assert.equal(target.pathname,"/hotels");
  assert.equal(target.searchParams.get("placeId"),placeId);assert.equal(target.searchParams.get("name"),city);
  assert.equal(target.searchParams.get("checkin"),"2026-12-17");assert.equal(target.searchParams.get("checkout"),"2026-12-18");assert.equal(target.searchParams.get("currency"),"INR");
  assert.deepEqual(JSON.parse(atob(target.searchParams.get("occupancies"))),party);
 }
 for(const [city,country] of [["Goa","GB"],["Lyon","FR"],["Dubai International Airport","AE"]]){
  const result=search({city,country,catalogue:"1"});
  assert.equal(result[0].capability,"destination-picker");assert.equal(new URL(result[0].href).searchParams.has("placeId"),false);
 }
 assert.equal(search({city:"Goa",country:"IN",catalogue:"false"}),null);
 const form=read("src/components/hotel/HotelOptionSelector.tsx");
 assert.equal((form.match(/params\.set\("catalogue","1"\)/g)||[]).length,2);
});
