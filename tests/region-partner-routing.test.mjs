import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import ts from "typescript";
import vm from "node:vm";
const source=readFileSync(new URL("../src/lib/travel/region-partner-routing.ts",import.meta.url),"utf8");
const airports={NUE:{countryCode:"DE",city:"Nuremberg"},BKK:{countryCode:"TH",city:"Bangkok"},BOM:{countryCode:"IN",city:"Mumbai"},CCU:{countryCode:"IN",city:"Kolkata"}};
const mod={exports:{}};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,URL,URLSearchParams,require(name){if(name==="server-only")return {};if(name.includes("worldwide-airports"))return {resolveWorldwideAirport:async code=>airports[code]??null};if(name.includes("deepLinkFactory"))return {cleanLinkPlace:v=>typeof v==="string"&&/^[\\p{L}\\p{M} .'-]{2,80}$/u.test(v)?v:null};throw Error(name);}});
const {resolveRegionPartners:resolve,preservePartnerHref:preserve,REGION_PARTNER_PROGRAMS:registry}=mod.exports;
const hrefs={"12go":"https://transport.gthproglobal.com/train/tokyo/kyoto","bookaway":"https://www.bookaway.com/bus/reviewed?offer_id=34&aff_id=123","getyourguide":"https://www.getyourguide.com/s/?partner_id=fixture&cmp=city","trip":"https://www.trip.com/hotels/?Allianceid=123&SID=456&trip_sub1=&trip_sub3=fixture"};
function candidate(id,country,city,vertical){return {id,country,city,vertical,href:hrefs[id]??"https://"+registry[id].hosts[0]+"/fixture",coverageVerified:true,attributionVerified:true};}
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
 assert.deepEqual(await ids("events","GB","London","LON",["p1travel","seatgeek"]),["p1travel"]);
 assert.deepEqual(await ids("events","US","New York","NYC",["p1travel","seatgeek"]),["seatgeek"]);
 assert.deepEqual(await ids("hotels","JP","Tokyo","TYO",["trip","nuitee"]),["nuitee","trip"]);
 assert.deepEqual(await ids("cars","GB","London","LON",["qeeq","autoeurope","localrent"]),["autoeurope","localrent"]);
 assert.deepEqual(await ids("cars","IN","Mumbai","BOM",["qeeq","economybookings","localrent"]),["qeeq","economybookings"]);
 assert.deepEqual(await ids("esim","JP","Tokyo","TYO",["gigsky","airalo","saily"],{originCountry:"IN"}),["gigsky","airalo"]);
 assert.deepEqual(await ids("esim","JP","Tokyo","TYO",["gigsky"],{originCountry:"JP"}),[]);
 assert.deepEqual(await ids("claims","JP","Tokyo","TYO",["airhelp","compensair","yesim"]),["airhelp","compensair"]);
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
test("retired insurance host absent from tracked source and scripts",()=>{
 const retired="ekta"+"traveling";
 const walk=dir=>{for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(?:ts|tsx|js|mjs|json|py|md|ya?ml)$/.test(p))assert.ok(!readFileSync(p,"utf8").toLowerCase().includes(retired),p);}};
 for(const dir of ["src","scripts","tests"])walk(new URL("../"+dir,import.meta.url).pathname);
});
