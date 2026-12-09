import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
function load(path,imports={}){const mod={exports:{}};vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,Date,URL,URLSearchParams,Response,require:n=>{if(n in imports)return imports[n];throw Error(n);}});return mod.exports;}
const station=load("src/lib/travel/rail-stations.ts"),choices=load("src/lib/travel/rail-booking-choices.ts",{"./rail-stations":station}),book=load("src/lib/travel/bookaway-routes.ts"),data=load("src/lib/travel/transport-console-data.ts");
const {connectedGroundPlan:plan}=load("src/lib/travel/connected-transport-search.ts",{"./rail-stations":station,"./rail-booking-choices":choices,"./bookaway-routes":book,"./transport-console-data":data});
const now=new Date("2026-12-10T06:00:00Z"),base={mode:"train",from:"IN-CSMT",to:"IN-PUNE",people:"2",date:"2026-12-17"};
test("India rail uses reviewed branded route only after conservative 96 hours",()=>{
 const later=plan(base,now);assert.equal(later.provider,"12go");assert.equal(later.city,"Pune");assert.equal(later.prefilled,true);assert.equal(new URL(later.target,"https://gthproglobal.com").searchParams.get("to"),"Pune Jn");
 const early=plan({...base,date:"2026-12-14"},now);assert.equal(early.target,null);assert.equal(early.official,true);assert.equal(early.shortNotice,true);
 const howrah=plan({...base,to:"IN-HWH"},now,[...station.railStationSeeds,{code:"HWH",name:"Howrah Jn",area:"",country:"IN"}]);assert.equal(howrah.city,"Howrah");assert.equal(howrah.target,null);assert.equal(howrah.official,true);
});
test("reviewed Bookaway train is independent; no invented prefill or wrong-country routing",()=>{
 const p=plan({...base,from:"Bangkok, TH",to:"Chiang Mai, TH"},now);assert.equal(p.provider,"bookaway");assert.equal(p.prefilled,false);assert.match(p.target,/^\/go\/transport\/bookaway\?/);
 assert.equal(plan({...base,from:"Bangkok, IN",to:"Chiang Mai, TH"},now),null);assert.equal(plan({...base,from:"https://evil.test",to:"Chiang Mai, TH"},now),null);
});
test("single-submit surface gates arrival section and preserves validated search",()=>{
 const ui=read("src/components/travel/ConnectedGroundSearch.tsx"),landing=read("src/components/travel/TransportMarketplaceLanding.tsx");
 assert.match(ui,/event.preventDefault\(\)/);assert.match(ui,/window.open\("\/go\/transport\/marketplace-search\?"/);assert.match(ui,/result&&<Arrival/);assert.match(landing,/aria-pressed=\{selected===id\}/);assert.doesNotMatch(landing,/href=\{transportBookingHref\(id,journey/);assert.match(ui,/data-gth-arrival-city=\{plan.city\}/);
});
