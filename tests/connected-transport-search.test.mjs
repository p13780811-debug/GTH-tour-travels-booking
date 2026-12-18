import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
function load(path,imports={}){const mod={exports:{}};vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,Date,URL,URLSearchParams,Response,btoa,atob,require:n=>{if(n in imports)return imports[n];throw Error(n);}});return mod.exports;}
const station=load("src/lib/travel/rail-stations.ts"),choices=load("src/lib/travel/rail-booking-choices.ts",{"./rail-stations":station}),book=load("src/lib/travel/bookaway-routes.ts"),data=load("src/lib/travel/transport-console-data.ts");
const terminals=load("src/lib/travel/transport-terminals.ts");
const trip=load("src/lib/travel/trip-direct-affiliate.ts"),wl=load("src/lib/travel/hotel-whitelabel.ts"),hotel=load("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":wl});
const {groundAlternatives,groundHotelHref,connectedGroundPlan:plan,readGroundIntent,retainedGroundHref,resolveModeAwareLegacyTransport}=load("src/lib/travel/connected-transport-search.ts",{"./rail-stations":station,"./rail-booking-choices":choices,"./bookaway-routes":book,"./transport-console-data":data,"./transport-terminals":terminals,"./trip-direct-affiliate":trip,"./hotel-routing":hotel});
const now=new Date("2026-12-10T06:00:00Z"),base={mode:"train",from:"IN-CSMT",to:"IN-PUNE",people:"2",date:"2026-12-17"};
test("India rail uses reviewed branded route only after conservative 96 hours",()=>{
 const later=plan(base,now);assert.equal(later.provider,"12go");assert.equal(later.city,"Pune");assert.equal(later.prefilled,true);assert.equal(new URL(later.target,"https://gthproglobal.com").searchParams.get("to"),"Pune Jn");
 const early=plan({...base,date:"2026-12-14"},now);assert.equal(new URL(early.target).hostname,"www.irctc.co.in");assert.equal(early.official,true);assert.equal(early.shortNotice,true);
 const howrah=plan({...base,to:"IN-HWH"},now,[...station.railStationSeeds,{code:"HWH",name:"Howrah Jn",area:"",country:"IN"}]);assert.equal(howrah.city,"Howrah");assert.equal(new URL(howrah.target).hostname,"www.irctc.co.in");assert.equal(howrah.official,true);
});
test("reviewed Bookaway train is independent; no invented prefill or wrong-country routing",()=>{
 const p=plan({...base,from:"Bangkok, TH",to:"Chiang Mai, TH"},now);assert.equal(p.provider,"bookaway");assert.equal(p.prefilled,false);assert.match(p.target,/^\/go\/transport\/bookaway\?/);
 assert.equal(plan({...base,from:"Bangkok, IN",to:"Chiang Mai, TH"},now),null);assert.equal(plan({...base,from:"https://evil.test",to:"Chiang Mai, TH"},now),null);
});
test("single-submit surface gates arrival section and preserves validated search",()=>{
 const ui=read("src/components/travel/ConnectedGroundSearch.tsx"),landing=read("src/components/travel/TransportMarketplaceLanding.tsx");
 assert.match(ui,/event.preventDefault\(\)/);assert.match(ui,/window.open\(plan.target.startsWith/);assert.match(ui,/result&&<Arrival/);assert.match(landing,/aria-pressed=\{selected===id\}/);assert.doesNotMatch(landing,/href=\{transportBookingHref\(id,journey/);assert.match(ui,/data-gth-arrival-city=\{plan.city\}/);
});

test("Mumbai and Mazgaon ferry searches use the real crossing, never 12Go taxi",()=>{
 for(const from of ["Mumbai","Mazgaon, IN","Bhaucha Dhakka","Ferry Wharf"]){
  for(const to of ["Alibaug","Alibag, IN","Mandwa Jetty"]){
   const p=plan({mode:"ferry",from,to,date:base.date,people:"2"},now);
   assert.equal(p.provider,"official-ferry");assert.equal(new URL(p.target).hostname,"www.m2mferries.com");
   assert.equal(p.from,"Bhaucha Dhakka, Mumbai");assert.equal(p.to,"Mandwa Jetty");assert.equal(p.prefilled,false);
   assert.equal(p.official,false);
   if(to.startsWith("Aliba"))assert.match(p.note,/separate connection/);
  }
 }
 const back=plan({mode:"ferry",from:"Mandwa, IN",to:"Mumbai, IN",date:base.date,people:"2"},now);
 assert.equal(back.from,"Mandwa Jetty");assert.equal(back.to,"Bhaucha Dhakka, Mumbai");assert.equal(back.provider,"official-ferry");
 const wrong=plan({mode:"ferry",from:"Mumbai, IN",to:"Mandwa, IN",date:base.date,people:"2",fromTerminal:"rassada"},now);
 assert.equal(wrong.provider,null);assert.equal(wrong.target,null);assert.equal(wrong.prefilled,false);
 assert.equal(plan({mode:"ferry",from:"Mumbai, GB",to:"Mandwa, IN",date:base.date,people:"2"},now),null);
});
test("reviewed ferry and inland transport are distinct; invalid terminal pairs never guess",()=>{
 const q={date:base.date,people:"2"};
 assert.equal(plan({...q,mode:"ferry",from:"Bangkok, TH",to:"Chiang Mai, TH"},now).target,null);
 assert.equal(plan({...q,mode:"bus",from:"Bangkok, TH",to:"Chiang Mai, TH"},now).provider,"bookaway");
 const terminal=plan({...q,mode:"ferry",from:"Phuket, TH",to:"Koh Phi Phi, TH",fromTerminal:"rassada",toTerminal:"ton-sai-phi-phi"},now);
 assert.equal(terminal.provider,"12go");assert.equal(terminal.city,"Koh Phi Phi");
 assert.equal(new URL(terminal.target,"https://gthproglobal.com").searchParams.get("to"),"Ton Sai Pier Koh Phi Phi");
 const invalid=plan({...q,mode:"ferry",from:"Phuket, TH",to:"Koh Phi Phi, TH",fromTerminal:"rassada",toTerminal:"pune-jn"},now);
 assert.equal(invalid.target,null);assert.equal(invalid.provider,null);assert.equal(invalid.prefilled,false);
 assert.equal(plan({...q,mode:"train",from:"Mumbai CST",to:"Pune Jn"},now).provider,"12go");
 assert.equal(plan({...q,mode:"train",from:"Mumbai CST",to:"Pune Jn",date:"2026-12-12"},now).provider,"irctc");
});
test("all default ground gateways share request parsing and retain unsupported intent",()=>{
 const input=readGroundIntent(new URLSearchParams({mode:"ferry",from:"Mumbai, IN",to:"Alibaug, IN",date:base.date,people:"2"}));
 assert.equal(input.mode,"ferry");assert.equal(readGroundIntent(new URLSearchParams("mode=ferry&mode=train&from=x&to=y&date=2026-12-17&people=2")),null);
 const u=new URL(retainedGroundHref(input),"https://gthproglobal.com");assert.equal(u.searchParams.get("from"),"Mumbai, IN");assert.equal(u.searchParams.get("to"),"Alibaug, IN");assert.equal(u.searchParams.get("search"),"unsupported");
 assert.match(read("src/app/go/transport/search/route.ts"),/connectedGroundPlan\(input\)/);
 assert.match(read("src/app/go/transport/reserve/route.ts"),/connectedGroundPlan\(input\)/);
 assert.match(read("src/app/go/12go/route.ts"),/resolveModeAwareLegacyTransport\(request.url,resolveTransportRedirect\)/);
 assert.match(read("scripts/cloudflare-native-redirects.mjs"),/resolveModeAwareLegacyTransport\(url.href,resolveTransportRedirect,fetcher\)/);
});

test("native and framework legacy route share decision; verified Thai train keeps supplier contract, wrong-mode ferry cannot probe",async()=>{
 const baseUrl="https://www.gthproglobal.com/go/12go?";
 const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 let calls=0;
 const expectedLegacyTarget="https://transport.gthproglobal.com/en/train/bangkok/chiang-mai";
 const resolve=async()=>{calls++;return expectedLegacyTarget;};
 const input={mode:"train",from:"Bangkok",to:"Chiang Mai",date,people:"2"};
 assert.equal(await resolveModeAwareLegacyTransport(baseUrl+new URLSearchParams(input),resolve),expectedLegacyTarget);
 const blocked=new URL(await resolveModeAwareLegacyTransport(baseUrl+new URLSearchParams({...input,mode:"ferry"}),resolve));
 assert.equal(blocked.hostname,"www.gthproglobal.com");assert.equal(blocked.pathname,"/transport");assert.equal(blocked.searchParams.get("search"),"unsupported");assert.equal(calls,1);
 const ferry=new URL(await resolveModeAwareLegacyTransport(baseUrl+new URLSearchParams({...input,mode:"ferry",from:"Mazgaon",to:"Alibaug"}),resolve));
 assert.equal(ferry.hostname,"www.m2mferries.com");assert.equal(calls,1);
});

test("unmapped rail and hotel destinations retain honest fallback",()=>{
 const rail=plan({...base,from:"Nuremberg, DE",to:"Munich, DE"},now);assert.equal(rail.provider,"trip");assert.equal(rail.prefilled,false);assert.equal(new URL(rail.target).pathname,"/trains/");
 const known=new URL(groundHotelHref("Mumbai","IN",base.date,"2","INR",now));assert.equal(known.hostname,"hotel.gthproglobal.com");assert.ok(known.searchParams.get("placeId"));assert.equal(known.searchParams.get("checkin"),base.date);
 const unknown=new URL(groundHotelHref("Pune","IN",base.date,"2","INR",now),"https://www.gthproglobal.com");assert.equal(unknown.pathname,"/hotels");assert.equal(unknown.searchParams.get("city"),"Pune");assert.equal(unknown.searchParams.get("adults"),"2");
 assert.equal(groundHotelHref("https://evil.test","IN",base.date,"2","INR",now),null);
});

test("Howrah to Digha has no invented ferry or automatic mode switch",()=>{
 const intent={mode:"ferry",from:"Howrah, IN",to:"Digha, IN",date:base.date,people:"1"};
 assert.equal(plan(intent,now).target,null);
 const choices=groundAlternatives(intent,now);
 assert.equal(choices.length,1);
 assert.equal(choices[0].mode,"train");
 assert.equal(choices[0].target,"https://www.irctc.co.in/nget/train-search");
 assert.equal(choices[0].prefilled,false);
 assert.equal(groundAlternatives({...intent,fromTerminal:"unknown"},now).length,0);
 assert.equal(groundAlternatives({...intent,from:"Howrah, GB"},now).length,0);
 assert.equal(groundAlternatives({...intent,from:"https://evil.test"},now).length,0);
});
test("alternative links preserve reviewed mode and selected trip, never claim a ferry",()=>{
 const intent={mode:"ferry",from:"Mumbai, IN",to:"Pune, IN",people:"3",date:base.date};
 const bus=groundAlternatives(intent,now).find(x=>x.mode==="bus");
 const q=new URL(bus.target,"https://www.gthproglobal.com").searchParams;
 for(const [k,v] of Object.entries({mode:"bus",date:intent.date,people:"3",from:"Mumbai",to:"Pune"}))assert.equal(q.get(k),v);
 assert.equal(groundAlternatives({...intent,mode:"bus"},now).length,0);
 const ui=read("src/components/travel/ConnectedGroundSearch.tsx");
 assert.doesNotMatch(ui,/Choose a booking search below/);
 assert.match(ui,/plan.target&&plan.city/);
});
