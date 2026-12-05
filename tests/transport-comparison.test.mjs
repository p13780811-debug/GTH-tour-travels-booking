import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";

const dependencies={
 "@/lib/travel/bookaway-routes":load("src/lib/travel/bookaway-routes.ts"),
 "@/lib/travel/transport-console-data":load("src/lib/travel/transport-console-data.ts"),
 "@/lib/router/deepLinkFactory":{
  cleanLinkPlace:v=>typeof v==="string"&&v.length<=80&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,'’‘()&–—-]*$/u.test(v)?v:null,
  linkDate:v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return NaN;
   const n=Date.parse(v+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n:NaN;}
 },
};
const {transportComparison}=load("src/components/travel/transport-comparison.ts",dependencies);
const now=new Date("2027-01-01T12:00:00Z");
const ferry={mode:"ferry",from:"Koh Phi Phi, TH",to:"Phuket, TH",date:"2027-01-15",people:3};
const expected={...ferry,people:"3"};
function query(href){const u=new URL(href,"https://www.gthproglobal.com");assert.equal(u.pathname,"/go/transport/reserve");return Object.fromEntries(u.searchParams);}
test("reviewed 12Go and Klook handoffs preserve the same itinerary; exact Bookaway route stays editorial",()=>{
 const on=transportComparison(ferry,now);
 assert.deepEqual({...on.retained},ferry);
 assert.deepEqual(query(on.expressHref),expected);
 assert.deepEqual(query(on.discoveryHref),{...expected,option:"alternative"});
 assert.equal(on.bookawayMatched,true);
 assert.equal(Object.keys(on).some(key=>key==="bookawayHref"),false);
});
test("direction, mode and country remain exact; unsupported regional options stay unlinked",()=>{
 const from={mode:"train",from:"Tokyo, JP",to:"Kyoto, JP",date:"2027-01-15",people:2};
 const reviewed=transportComparison(from,now);assert.ok(reviewed.expressHref&&reviewed.discoveryHref);assert.equal(reviewed.bookawayMatched,false);
 for(const input of [{...from,from:"Tokyo, US"},{...from,mode:"ferry"},{...from,from:"London, GB",to:"Edinburgh, GB"}]){
  const result=transportComparison(input,now);assert.ok(result.retained);assert.equal(result.expressHref,null);assert.equal(result.bookawayMatched,false);assert.equal(result.discoveryHref,null);
 }
 const backwards=transportComparison({...ferry,from:ferry.to,to:ferry.from},now);
 assert.equal(backwards.bookawayMatched,false);assert.ok(backwards.expressHref&&backwards.discoveryHref);
});
test("invalid date, passenger count and malformed place do not create links",()=>{
 for(const patch of [{date:"2027-02-31"},{date:"2026-12-01"},{people:0},{people:9},{from:"https://evil.example"},{to:ferry.from},{mode:"pass"}])
   assert.equal(transportComparison({...ferry,...patch},now),null);
});
test("mobile transport console compares the same selected itinerary without replacing the existing reserve form",()=>{
 const panel=readFileSync("src/components/travel/TransportComparison.tsx","utf8");
 const consoleSource=readFileSync("src/components/travel/FlagshipTransportConsole.tsx","utf8");
 const landing=readFileSync("src/app/transport/page.tsx","utf8");
 assert.ok(landing.includes("enableComparison"));
 assert.ok(consoleSource.includes('action="/go/transport/reserve" method="GET"'));
 assert.ok(consoleSource.includes("<TransportComparison mode={mode} from={from} to={to} date={date} people={people}/>"));
 assert.match(panel,/Powered by 12Go/);
 assert.match(panel,/no booking link is shown/);
 assert.match(panel,/not live seats or prices/);
 assert.doesNotMatch(panel,/Bookaway|Klook/);
 assert.match(panel,/Powered by 12Go/);
});
