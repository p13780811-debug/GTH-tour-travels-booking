import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {cleanLinkPlace} from "../src/lib/router/deepLinkFactory.ts";
import ts from "typescript";
import vm from "node:vm";
const source=readFileSync(new URL("../src/lib/travel/region-partner-routing.ts",import.meta.url),"utf8");
const rows=JSON.parse(readFileSync(new URL("../public/reference/worldwide-airports.json",import.meta.url),"utf8"));
const airports=new Map(rows.map(([code,,city,countryCode])=>[code,{city,countryCode}]));
const mod={exports:{}};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,URL,URLSearchParams,require(name){if(name==="server-only")return {};if(name.includes("worldwide-airports"))return {resolveWorldwideAirport:async code=>airports.get(code)??null};if(name.includes("deepLinkFactory"))return {cleanLinkPlace};throw Error(name);}});
const {resolveRegionPartners:resolve,preservePartnerHref:preserve,REGION_PARTNER_PROGRAMS:registry}=mod.exports;
const hrefs={welcome:"https://tpo.lv/GFuzmgYk","12go":"https://transport.gthproglobal.com/train/tokyo/kyoto","bookaway":"https://www.bookaway.com/bus/reviewed?offer_id=34&aff_id=123","getyourguide":"https://www.getyourguide.com/s/?partner_id=fixture&cmp=city","trip":"https://www.trip.com/hotels/?Allianceid=123&SID=456&trip_sub1=&trip_sub3=fixture"};
function candidate(id,country,city,vertical){return {id,country,city,vertical,href:hrefs[id]??registry[id].approvedHref??"https://"+registry[id].hosts[0]+"/fixture",coverageVerified:true,attributionVerified:true};}
async function ids(vertical,country,city,iata,available,extra={}){
 const res=await resolve({vertical,country,city,iata,...extra},available.map(id=>candidate(id,country,city,vertical)));
 return Array.from(res,x=>x.id);
}
test("ground selection is capped and destination/coverage aware",async()=>{
 for(const [code,city,iata] of [["DE","Nuremberg","NUE"],["GB","London","LON"],["US","New York","NYC"]])
  assert.deepEqual(await ids("ground",code,city,iata,["12go","bookaway"]),["bookaway","12go"]);
 for(const [code,city,iata] of [["TH","Bangkok","BKK"],["JP","Tokyo","TYO"],["IN","Mumbai","BOM"],["IN","Kolkata","CCU"]])
  assert.deepEqual(await ids("ground",code,city,iata,["bookaway","12go"]),["12go","bookaway"]);
 assert.deepEqual(await ids("ground","GB","London","LON",["12go"]),["12go"]);
 assert.deepEqual(await ids("ground","IN","Mumbai","CCU",["12go"]),[]);
 assert.deepEqual(await ids("ground","ZZ","Mumbai","BOM",["12go"]),[]);
});
test("vertical priority, eligibility and strict cap",async()=>{
 assert.deepEqual(await ids("tours","GB","London","LON",["gocity","wegotrip","getyourguide"]),["getyourguide","wegotrip"]);
 assert.deepEqual(await ids("passes","GB","London","LON",["gocity","wegotrip","getyourguide"]),["gocity","getyourguide"]);
 assert.deepEqual(await ids("tours","TH","Bangkok","BKK",["getyourguide","kkday","klook"]),["klook","kkday"]);
 assert.deepEqual(await ids("events","GB","London","LON",["p1travel","seatgeek"]),[]);
 assert.deepEqual(await ids("events","US","New York","NYC",["p1travel","seatgeek"]),[]);
 assert.deepEqual(await ids("events","US","New York","NYC",["p1travel","seatgeek","ticketnetwork"]),["ticketnetwork"]);
 for(const id of ["p1travel","seatgeek"])assert.equal(preserve(id,candidate(id,"US","New York","events").href),null);
 assert.deepEqual(await ids("hotels","JP","Tokyo","TYO",["trip","nuitee"]),["nuitee","trip"]);
 assert.deepEqual(await ids("cars","GB","London","LON",["qeeq","autoeurope","localrent"]),["autoeurope","localrent"]);
 assert.deepEqual(await ids("cars","IN","Mumbai","BOM",["qeeq","economybookings","localrent"]),["qeeq","economybookings"]);
 assert.deepEqual(await ids("esim","JP","Tokyo","TYO",["gigsky","airalo","saily"],{originCountry:"IN"}),["gigsky","airalo"]);
 assert.deepEqual(await ids("esim","JP","Tokyo","TYO",["gigsky"],{originCountry:"JP"}),[]);
 assert.deepEqual(await ids("claims","JP","Tokyo","TYO",["airhelp","compensair","yesim"]),["airhelp","compensair"]);
 assert.deepEqual(await ids("transfers","GB","London","LON",["intui","welcome","gettransfer","kiwitaxi"]),["kiwitaxi","welcome"]);
 assert.deepEqual(await ids("transfers","TH","Bangkok","BKK",["intui","welcome","gettransfer","kiwitaxi"]),["kiwitaxi","intui"]);
 assert.deepEqual(await ids("scooters","TH","Bangkok","BKK",["bikesbooking","localrent"],{leisureScooterHub:true}),["bikesbooking","localrent"]);
 assert.deepEqual(await ids("scooters","TH","Bangkok","BKK",["bikesbooking"]),[]);
 assert.deepEqual(await ids("luggage","US","New York","NYC",["radical"]),["radical"]);
 assert.deepEqual(await ids("flights","US","New York","NYC",["trip","kiwi","aviasales"]),["aviasales","kiwi"]);
 const c=candidate("12go","IN","Mumbai","ground");
 assert.equal((await resolve({vertical:"ground",country:"IN",city:"Mumbai",iata:"BOM"},[{...c,coverageVerified:false}])).length,0);
});
test("direct attribution is returned byte-for-byte and unsafe URLs fail closed",()=>{
 for(const id of ["trip","getyourguide","bookaway","12go"])assert.equal(preserve(id,hrefs[id]),hrefs[id]);
 assert.equal(preserve("nuitee","https://hotel.gthproglobal.com/hotels/lp12345?currency=USD"),"https://hotel.gthproglobal.com/hotels/lp12345?currency=USD");
 assert.equal(preserve("trip","https://www.trip.com/hotels/"),null);
 assert.equal(preserve("trip","https://www.trip.com.evil.test/?Allianceid=123&SID=456"),null);
 assert.equal(preserve("trip","https://www.trip.com@evil.test/?Allianceid=123&SID=456"),null);
 assert.equal(preserve("12go","/go/transport?next=https://evil.test"),null);
 assert.equal(preserve("getyourguide","https://getyourguide.tpo.lv/fixture"),null);
 assert.equal(preserve("ekta","https://example.com"),null);
});
test("owner-supplied program URLs preserve exact attribution",()=>{
 for(const id of ["airalo","autoeurope"]){const p=registry[id];assert.equal(p.evidence,"owner-supplied");assert.equal(preserve(id,p.approvedHref),p.approvedHref);assert.equal(preserve(id,p.approvedHref+"?extra=1"),null);}
});
test("retired insurance host absent from all tracked repository text",()=>{
 const retired="ekta"+"traveling";
 const root=fileURLToPath(new URL("../",import.meta.url));
 const files=execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8",maxBuffer:8*1024*1024}).split("\0").filter(Boolean);
 for(const file of files){
  if(!/\.(?:ts|tsx|js|jsx|mjs|cjs|json|py|md|ya?ml|sql|txt|html|csv|toml|svg|sh|css)$/i.test(file)&&!file.startsWith(".env"))continue;
  const body=readFileSync(new URL("../"+file.split("/").map(encodeURIComponent).join("/"),import.meta.url),"utf8");
  assert.ok(!body.toLowerCase().includes(retired),file);
 }
});
