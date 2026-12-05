import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const read = f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
function load(file,imports={}){
 const module={exports:{}};
 const code=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.equal(code.diagnostics.length,0);
 vm.runInNewContext(code.outputText,{module,exports:module.exports,URLSearchParams,require:n=>{if(n in imports)return imports[n];throw Error(n);}});
 return module.exports;
}
const stations=load("src/lib/travel/transport-console-data.ts");
const {railBookingChoices}=load("src/lib/travel/rail-booking-choices.ts",{"./transport-console-data":stations});
const now=new Date("2026-12-05T00:00:00Z");
const point={from:"Mumbai",to:"Goa",date:"2026-12-23",people:1};
test("Mumbai to Goa retains itinerary and offers official rail first without inferring inventory",()=>{
 const r=railBookingChoices(point,now);
 assert.equal(r.official.href,"https://www.irctc.co.in/nget");
 assert.equal(r.official.stations[0],"Mumbai CSMT (CSMT)");
 assert.equal(r.official.stations[1],"Madgaon Junction (MAO)");
 assert.equal(r.date,point.date);
 assert.equal(r.people,1);
 assert.equal(r.partner,"/go/transport/reserve?mode=train&from=Mumbai&to=Goa&date=2026-12-23&people=1");
 const reverse=railBookingChoices({...point,from:"MAO",to:"CSMT"},now);
 assert.match(reverse.partner,/mode=train&from=Goa&to=Mumbai/);
 assert.equal(reverse.official.stations[0],"Madgaon Junction (MAO)");
});
test("unsupported, conflicting and invalid rail selections cannot become bus or flight searches",()=>{
 for(const trip of [{from:"Mumbai, GB"},{to:"Goa, JP"},{from:"MAO"},{date:"2026-12-32"},{date:"2026-12-01"},{people:9}]){
  assert.equal(railBookingChoices({...point,...trip},now),null);
 }
 const unknown=railBookingChoices({...point,to:"London"},now);
 assert.equal(unknown.official,null);assert.equal(unknown.partner,null);
});
test("default rail form stays first-party and the published Train page shows only train route cards",()=>{
 const page=read("src/app/train/page.tsx"), console=read("src/components/travel/FlagshipTransportConsole.tsx"), panel=read("src/components/travel/RailBookingOptions.tsx");
 assert.match(page,/<FlagshipTransportPage mode="train" railOnly\/>/);
 assert.match(console,/formAction=\{mode==="train"\?"\/train#journey-search":undefined\}/);
 assert.match(console,/\(!railOnly\|\|route.mode==="train"\)/);
 assert.match(panel,/does not show live seats/);
 assert.match(panel,/this link does not prefill them/);
});
