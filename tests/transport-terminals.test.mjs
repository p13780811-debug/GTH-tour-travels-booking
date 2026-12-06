import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {terminalSearchHref,transportTerminals} from "../src/lib/travel/transport-terminals.ts";
const now=new Date("2026-12-05T00:00:00Z"),date="2026-12-23",people=3;
const ferry={mode:"ferry",fromCity:"Phuket, TH",toCity:"Koh Phi Phi, TH",fromTerminal:"rassada",toTerminal:"ton-sai-phi-phi",date,people};
const bus={mode:"bus",fromCity:"Mumbai, IN",toCity:"Pune, IN",fromTerminal:"mumbai-dadar",toTerminal:"pune-jn",date,people};
function read(q){const u=new URL(q,"https://www.gthproglobal.com");assert.equal(u.pathname,"/go/transport/search");return Object.fromEntries(u.searchParams);}
test("exact ferry piers travel to, and back from, the verified partner route",()=>{
 assert.deepEqual(read(terminalSearchHref(ferry,now)),{mode:"ferry",from:"Rassada Pier",to:"Ton Sai Pier Koh Phi Phi",date,people:"3"});
 assert.deepEqual(read(terminalSearchHref({...ferry,fromCity:ferry.toCity,toCity:ferry.fromCity,fromTerminal:ferry.toTerminal,toTerminal:ferry.fromTerminal},now)),{mode:"ferry",from:"Ton Sai Pier Koh Phi Phi",to:"Rassada Pier",date,people:"3"});
});
test("bus boarding and arrival stops pass through exactly and don't assume reverse",()=>{
 assert.deepEqual(read(terminalSearchHref(bus,now)),{mode:"bus",from:"Mumbai Dadar",to:"Pune Jn",date,people:"3"});
 assert.equal(terminalSearchHref({...bus,fromCity:bus.toCity,toCity:bus.fromCity,fromTerminal:bus.toTerminal,toTerminal:bus.fromTerminal},now),null);
 const asia={...bus,fromCity:"Phuket",toCity:"Krabi",fromTerminal:"phuket-bus-2",toTerminal:"krabi-bus"};
 assert.equal(read(terminalSearchHref(asia,now)).to,"Krabi Bus Terminal");
});
test("unsupported terminal and wrong city are never silently converted into city links",()=>{
 for(const change of [{fromTerminal:""},{fromCity:"Phuket, IN"},{toTerminal:"pune-jn"},{toCity:"Bangkok"},{people:9},{date:"2026-12-32"}]){
  assert.equal(terminalSearchHref({...ferry,...change},now),null);
 }
 assert.equal(transportTerminals("bus","Phuket, TH")[0].name,"Phuket Bus Terminal 2");
 assert.equal(transportTerminals("ferry","Phuket, TH")[0].name,"Rassada Pier");
 const console=readFileSync(new URL("../src/components/travel/FlagshipTransportConsole.tsx",import.meta.url),"utf8");
 assert.match(console,/if\(!isTerminalMode\(mode\)\|\|\(!fromTerminal&&!toTerminal\)\)return;[\s\S]+event.preventDefault\(\)/);
 assert.match(console,/if\(href\)window.location.assign\(href\);else setTerminalError\(true\)/);
});

test("boarding and arrival selects keep independent accessible labels and wait for hydration",()=>{
 const source=readFileSync(new URL("../src/components/travel/FlagshipTransportConsole.tsx",import.meta.url),"utf8");
 assert.match(source,/const terminalId=useId\(\)/);
 for(const [side,caption] of [["from","Boarding"],["to","Arrival"]]){
  assert.ok(source.includes('htmlFor={terminalId+"-'+side+'"}>'+caption+' {mode==="bus"?"stop":"pier"}</label>'));
  assert.ok(source.includes('<select id={terminalId+"-'+side+'"} disabled={!ready}'));
 }
});
