import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const read = f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
function load(file,imports={}){
 const fixtureModule={exports:{}};
 const code=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.equal(code.diagnostics.length,0);
 vm.runInNewContext(code.outputText,{module:fixtureModule,exports:fixtureModule.exports,URLSearchParams,require:n=>{if(n in imports)return imports[n];throw Error(n);}});
 return fixtureModule.exports;
}
const stations=load("src/lib/travel/rail-stations.ts");
const {railBookingChoices}=load("src/lib/travel/rail-booking-choices.ts",{"./rail-stations":stations});
const now=new Date("2026-12-05T00:00:00Z");
const point={from:"IN-CSMT",to:"IN-MAO",date:"2026-12-23",people:1};
test("Goa and Mumbai suggestions are exact, distinct station identities from the India index",()=>{
 const asset=JSON.parse(read("public/data/rail-stations-in-v1.json"));
 const directory=stations.readRailStationIndex(asset);
 assert.equal(directory.length,8958);
 const found=Array.from(stations.railStationSuggestions("Goa",directory),r=>r.code);
 for(const code of ["MAO","THVM","KRMI"])assert.ok(found.includes(code));
 assert.strictEqual(stations.lookupRailStation("Goa",directory),undefined);
 assert.equal(stations.lookupRailStation("IN-GOA",directory).name,"Gohad Road");
 assert.equal(stations.lookupRailStation("IN-GOA",directory).area,"Madhya Pradesh");
 assert.ok(["MAO","THVM","KRMI","PERN","CNO","VEN"].includes(found[0]));
 assert.equal(stations.lookupRailStation("CSTM",directory),undefined);
 assert.equal(stations.lookupRailStation("IN-CSMT",directory).code,"CSMT");
 assert.equal(stations.lookupRailStation("GB-CSMT",directory),undefined);
});
test("Goa and Pune links retain the station pair and selected date and travelers",()=>{
 const r=railBookingChoices(point,now);
 assert.equal(r.official.href,"https://www.irctc.co.in/nget");
 assert.equal(r.official.stations[0],"Mumbai CSMT (CSMT)");
 assert.equal(r.official.stations[1],"Madgaon Junction (MAO)");
 const parse=part=>Object.fromEntries(new URL(part,"https://www.gthproglobal.com").searchParams);
 assert.deepEqual(parse(r.partner),{mode:"train",from:"Mumbai CST",to:"Madgaon",date:"2026-12-23",people:"1"});
 const pune=railBookingChoices({...point,to:"IN-PUNE"},now);
 assert.equal(parse(pune.partner).to,"Pune Jn");
 const karmali=railBookingChoices({...point,to:"IN-KRMI"},now);
 assert.equal(karmali.partner,null);assert.ok(karmali.official.href);
});
test("city-only, wrong-country and invalid inputs never make a partner route",()=>{
 for(const t of [{from:"Mumbai"},{to:"Goa"},{from:"GB-CSMT"},{to:"IN-CSMT"},{date:"2026-12-32"},{people:9}]){
  assert.equal(railBookingChoices({...point,...t},now),null);
 }
 const railPage=read("src/components/travel/FlagshipTransportConsole.tsx");
 assert.match(railPage,/RailStationInput name="from"/);
 assert.match(railPage,/RailStationInput name="to"/);
 assert.match(railPage,/formAction="\/go\/transport\/search"/);
 assert.doesNotMatch(railPage,/formAction=\{mode==="train"/);
 assert.match(read("src/app/app/train/page.tsx"),/export \{default\} from "\.\.\/\.\.\/train\/page"/);
});

test("Find Trains uses the actual shared submit handler: Pune, Goa, invalid and unmapped pairs",()=>{
 const component=read("src/components/travel/FlagshipTransportConsole.tsx");
 const start=component.indexOf("onSubmit={event=>{"),end=component.indexOf("}}>",start);
 assert.ok(start>=0&&end>start);
 const handler=component.slice(start+"onSubmit={".length,end+1);
 function submit(overrides={}){
  const navigations=[],states=[];let prevented=0;
  const context={mode:"train",...point,stations:stations.railStationSeeds,
   railBookingChoices:(input,_now,rows)=>railBookingChoices(input,now,rows),
   window:{location:{assign:href=>navigations.push(href)}},
   setRailFallback:v=>states.push(["fallback",v]),setRailResults:v=>states.push(["results",v]),...overrides};
  vm.runInNewContext("("+handler+")",context)({preventDefault:()=>prevented++});
  return {navigations,states,prevented};
 }
 for(const to of ["IN-PUNE","IN-MAO"]){
  const actual=submit({to});
  assert.equal(actual.prevented,1);assert.deepEqual(actual.navigations,[railBookingChoices({...point,to},now).partner]);assert.deepEqual(actual.states,[]);
 }
 for(const to of ["IN-KRMI","IN-CSMT","Goa"]){
  const actual=submit({to});
  assert.equal(actual.prevented,1);assert.deepEqual(actual.navigations,[]);assert.deepEqual(actual.states,[["fallback",false],["results",true]]);
 }
 assert.deepEqual(submit({date:"2026-12-32"}).navigations,[]);
});
