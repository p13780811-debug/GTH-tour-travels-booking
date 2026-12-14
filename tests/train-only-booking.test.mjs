import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
import {loadConnectedGround} from "./helpers/connected-ground-loader.mjs";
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
 assert.deepEqual(parse(pune.partner),{mode:"train",from:"Mumbai CST",to:"Pune Jn",date:"2026-12-23",people:"1"});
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
 assert.match(railPage,/formAction=\{mode==="train"\?"\/go\/transport\/search":undefined\}/);
 assert.doesNotMatch(railPage,/formAction=\{mode==="train"\?"\/train#journey-search"/);
 assert.match(read("src/app/app/train/page.tsx"),/FlagshipTransportPage mode="train" railOnly/);
});

test("Find Trains directly submits reviewed station pairs and retains official-only options without a reload",()=>{
 const console=read("src/components/travel/FlagshipTransportConsole.tsx");
 const begin=console.indexOf("onSubmit={event=>{");
 const end=console.indexOf("}}>",begin);
 assert.ok(begin>=0&&end>begin);
 const handler=console.slice(begin+"onSubmit={".length,end+1);
 // Execute the actual component submit handler with isolated navigation and
 // state callbacks, not a fabricated supplier response.
 function submit(overrides={}){
  const navigations=[],states=[];let prevented=0;
  const context={mode:"train",...point,stations:stations.railStationSeeds,
   connectedGroundPlan:(input,_now,rows)=>loadConnectedGround().connectedGroundPlan(input,now,rows),
   window:{location:{assign:href=>navigations.push(href)}},
   setRailFallback:v=>states.push(["fallback",v]),setRailResults:v=>states.push(["results",v]),
   ...overrides};
  vm.runInNewContext("("+handler+")",context)({preventDefault:()=>prevented++});
  return {navigations,states,prevented};
 }
 for(const to of ["IN-PUNE","IN-MAO"]){
  const actual=submit({to});
  assert.equal(actual.prevented,1);assert.equal(actual.navigations.length,1);
  assert.equal(actual.navigations[0],railBookingChoices({...point,to},now).partner);
  assert.deepEqual(actual.states,[]);
 }
 for(const to of ["IN-KRMI","IN-CSMT","Goa"]){
  const actual=submit({to});
  assert.equal(actual.prevented,1);assert.deepEqual(actual.navigations,[]);
  assert.deepEqual(actual.states,[["fallback",false],["results",true]]);
 }
 const invalidDate=submit({date:"2026-12-32"});assert.deepEqual(invalidDate.navigations,[]);
});

test("native train form sends reviewed exact stations to the secure train-only provider and keeps unknown pairs local",async()=>{
 const mod={exports:{}};
 const source=ts.transpileModule(read("src/app/go/transport/search/route.ts"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const tomorrow=new Date(Date.now()+6*86400000).toISOString().slice(0,10);
 vm.runInNewContext(source,{module:mod,exports:mod.exports,Date,URL,URLSearchParams,Response,require:n=>{
  if(n==="next/server")return {NextResponse:{redirect:(target,status)=>new Response(null,{status,headers:{location:String(target)}})}};
  if(n==="@/lib/travel/rail-booking-choices")return {railBookingChoices};
  if(n==="@/lib/travel/connected-transport-search")return loadConnectedGround();
  throw Error(n);
 }});
 async function submit(to,extra=""){
  const url="https://www.gthproglobal.com/go/transport/search?"+new URLSearchParams({mode:"train",from:"IN-CSMT",to,date:tomorrow,people:"2",railSearch:"1"})+extra;
  const result=await mod.exports.GET({nextUrl:new URL(url),url});
  assert.equal(result.status,303);assert.match(result.headers.get("cache-control"),/no-store/);
  return new URL(result.headers.get("location"));
 }
 for(const [to,path] of [["IN-PUNE","/en/train/mumbai-cst/pune-jn"],["IN-MAO","/en/train/mumbai-cst/madgaon"]]){
  const url=await submit(to);assert.equal(url.hostname,"transport.gthproglobal.com");assert.equal(url.pathname,path);
  assert.equal(url.searchParams.get("date"),tomorrow);assert.equal(url.searchParams.get("people"),"2");assert.equal(url.searchParams.has("z"),false);
 }
 const unknown=await submit("IN-KRMI");assert.equal(unknown.pathname,"/train");assert.equal(unknown.searchParams.get("to"),"IN-KRMI");
 for(const [to,extra] of [["IN-CSMT",""],["IN-PUNE","&redirect=bad"],["IN-PUNE","&people=4"]]){
  const invalid=await submit(to,extra);assert.equal(invalid.pathname,"/train");assert.equal(invalid.searchParams.get("search"),"invalid");
 }
});
