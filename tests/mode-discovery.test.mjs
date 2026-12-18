import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createWorldwideAirportResolver} from "../src/lib/flights/arrival-marketplace.ts";
import {stopHints,transportTerminals} from "../src/lib/travel/transport-terminals.ts";
import {lookupRailStation,readRailStationIndex,railStationSuggestions,railOptionTitle} from "../src/lib/travel/rail-stations.ts";
const read=path=>readFileSync(path,"utf8");
test("Mumbai resolves to BOM in flights and five distinct station codes for rail",()=>{
 const airports=createWorldwideAirportResolver(JSON.parse(read("public/reference/worldwide-airports.json")));
 for(const q of ["MUM","BOM"])assert.equal(airports.search(q)[0].code,"BOM");
 const rows=readRailStationIndex(JSON.parse(read("public/data/rail-stations-in-v1.json")));
 const hits=railStationSuggestions("MUM",rows);
 assert.deepEqual(hits.slice(0,5).map(x=>x.code).sort(),["BDTS","CSMT","DR","LTT","MMCT"]);
 assert.equal(lookupRailStation("IN-BCT",rows).code,"MMCT");
 assert.equal(railStationSuggestions("BCT",rows)[0].code,"MMCT");
 assert.match(railOptionTitle(railStationSuggestions("CSMT",rows)[0]),/Chhatrapati Shivaji Maharaj Terminus/);
});
test("terminal selections belong to the requested mode and city",()=>{
 for(const [mode,id] of [["bus","mumbai-dadar"],["ferry","mumbai-ferry-wharf"]]){
  const [hint]=stopHints(mode,"MUM");
  assert.equal(hint.terminal,id);
  assert.ok(transportTerminals(mode,hint.value).some(stop=>stop.id===id));
 }
 assert.equal(stopHints("train","PAD")[0].value,"London, GB");
 assert.deepEqual(stopHints("bus","PAD"),[]);
});
test("home links directly to search surfaces and uses distinct local editorial images",()=>{
 const ui=read("src/components/home/HomepageSearchConsole.tsx");
 for(const path of ["/flights","/train","/bus","/ferry","/transfers"])assert.ok(ui.includes('"'+path+'"'));
 assert.doesNotMatch(ui,/name="(?:origin|destination|service)"/);
 const sections=JSON.parse(read("src/components/home/homepage-visual-library.json"));
 for(const id of ["india","island"]){
  const cards=sections.find(row=>row.id===id).cards;
  assert.ok(new Set(cards.map(x=>x.city)).size>=4);
  for(const card of cards.filter(c=>c.exactEditorial))assert.ok(existsSync("public"+card.exactEditorial));
 }
});
