import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
import {buildAirportRows,encodeAirportRows} from "../scripts/build-worldwide-airports.mjs";
import {createWorldwideAirportResolver,parseAirportIataQuery,validAirportIata,validAirportSearch,arrivalDistanceKm} from "../src/lib/flights/arrival-marketplace.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const raw=read("src/data/worldwide-airports.json"),rows=JSON.parse(raw),resolver=createWorldwideAirportResolver(rows);
test("worldwide scheduled commercial dataset is compact and unique",()=>{
 assert.ok(resolver.count>=3500);
 assert.equal(resolver.count,rows.length);
 assert.equal(raw,encodeAirportRows(rows));
 assert.ok(Buffer.byteLength(raw)<500000);
 assert.ok(new Set(rows.map(r=>r[3])).size>150);
});
test("resolve exact airport identity on diverse continents",()=>{
 for(const [code,country] of Object.entries({CCU:"IN",DXB:"AE",AKL:"NZ",LHR:"GB",JFK:"US",HND:"JP",GRU:"BR",IXB:"IN",CPT:"ZA",DOH:"QA",NBO:"KE",ZRH:"CH"})){
  const a=resolver.get(code);assert.ok(a,code);assert.equal(a.countryCode,country);assert.equal(a.code,code);assert.ok(a.name);assert.ok(Number.isFinite(a.lat)&&Number.isFinite(a.lon));
  assert.equal(resolver.search(code)[0].code,code);
 }
 assert.notEqual(resolver.get("HND").lon,resolver.get("NRT").lon);
 assert.ok(resolver.search("Auckland").some(a=>a.code==="AKL"));
 assert.ok(resolver.search("Sao Paulo").some(a=>a.code==="GRU"));
});
test("global nearby airports are unique, ordered, within 150km and never include the source",()=>{
 for(const code of ["CCU","DXB","AKL","LHR","JFK","HND","GRU","IXB"]){
  const airport=resolver.get(code),near=resolver.nearby(code);assert.ok(near.length<=4);
  assert.equal(new Set(near.map(x=>x.airport.code)).size,near.length);
  let last=-1;for(const n of near){assert.notEqual(n.airport.code,code);assert.ok(n.km>=last&&n.km<=150);assert.equal(n.km,arrivalDistanceKm(airport,n.airport.lat,n.airport.lon));last=n.km;}
 }
 for(const [origin,near] of [["DXB","SHJ"],["LHR","LGW"],["JFK","LGA"],["HND","NRT"]])assert.ok(resolver.nearby(origin).some(n=>n.airport.code===near),origin);
});
test("strict airport query, duplicate and malicious input rejected",()=>{
 for(const query of ["","iata=dxb","iata=DXB%20","iata=DXB&iata=LHR","iata=DXB&x=1","iata=XXXX","iata=%3Cscript%3E","iata=123","iata=__proto__"])assert.equal(parseAirportIataQuery(new URLSearchParams(query)),null);
 assert.equal(parseAirportIataQuery(new URLSearchParams("iata=DXB")),"DXB");
 assert.equal(resolver.get("ZZZ"),null);assert.deepEqual(resolver.nearby("invalid"),[]);assert.equal(validAirportSearch("<script>"),false);
 assert.throws(()=>createWorldwideAirportResolver([rows[0],rows[0]]));
});
test("generator filters scheduled service, valid coordinates and IATA; handles quoted commas",()=>{
 const header="type,name,latitude_deg,longitude_deg,iso_country,municipality,scheduled_service,iata_code";
 const csv=[header,'medium_airport,"Airport, A",12,34,IN,City,yes,AAA','small_airport,No service,12,34,IN,City,no,AAB','closed_airport,Closed,12,34,IN,City,yes,AAC','medium_airport,Invalid,91,34,IN,City,yes,AAD','medium_airport,Blank,,34,IN,City,yes,AAE','medium_airport,Bad code,12,34,IN,City,yes,aaF','small_airport,No city,0,0,IN,,yes,AAF'].join("\r\n");
 assert.deepEqual(buildAirportRows(csv),[["AAA","Airport, A","City","IN",12,34],["AAF","No city","","IN",0,0]]);
 assert.throws(()=>buildAirportRows(csv+"\nmedium_airport,Duplicate,1,2,IN,City,yes,AAA"));
});
test("client dependency isolation and cache contract",()=>{
 const server=read("src/lib/flights/worldwide-airports.server.ts");
 assert.match(server,/import "server-only"/);assert.match(server,/worldwide-airports\.json/);
 for(const p of ["src/components/flights/FlightAirportHotels.tsx","src/components/flights/FlightStickySearch.tsx","src/components/mobile/MarketplacePlaceField.tsx","src/lib/flights/arrival-marketplace.ts"])assert.doesNotMatch(read(p),/worldwide-airports\.json|worldwide-airports\.server/);
 for(const p of ["src/app/flights/page.tsx","src/app/app/flights/page.tsx"])assert.match(read(p),/resolveWorldwideAirport\(arrivalContext\?\.destination\)/);
 assert.match(read("src/app/api/flights/airport/route.ts"),/public, max-age=86400, s-maxage=604800/);
});

test("deployment airport asset preserves every row and is not a JS import",()=>{
 assert.equal(read("public/reference/worldwide-airports.json"),raw);
 assert.doesNotMatch(read("src/lib/flights/worldwide-airports.server.ts"),/import\s+\w+\s+from\s+["'][^"']+\.json["']/);
});
test("server uses the existing asset binding once, validates input and retries a failed load",async()=>{
 let calls=0,fail=true;
 const context={env:{GTH_CLOUDFLARE_INGRESS:"1",ASSETS:{fetch:async request=>{calls++;assert.equal(new URL(request.url).pathname,"/reference/worldwide-airports.json");return fail?new Response(null,{status:503}):new Response(raw);}}}};
 const lib=loadTenderTs("src/lib/flights/worldwide-airports.server.ts",{"server-only":{},"node:fs/promises":{readFile:()=>{throw Error("No Worker filesystem fallback");}},"node:path":{join:()=>{throw Error("No Worker filesystem fallback");}},"./arrival-marketplace":{createWorldwideAirportResolver,validAirportIata:code=>typeof code==="string"&&/^[A-Z]{3}$/.test(code),validAirportSearch}},{globalThis:{[Symbol.for("__cloudflare-context__")]:context}});
 assert.equal(await lib.resolveWorldwideAirport("invalid"),null);assert.equal(calls,0);
 await assert.rejects(lib.resolveWorldwideAirport("CCU"),/Airport reference unavailable/);
 fail=false;
 const values=await Promise.all([lib.resolveWorldwideAirport("CCU"),lib.resolveWorldwideAirport("DMK"),lib.nearbyWorldwideAirports("DXB"),lib.searchWorldwideAirports("London")]);
 assert.equal(calls,2);assert.equal(values[0].code,"CCU");assert.equal(values[1].countryCode,"TH");assert.ok(values[2].some(x=>x.airport.code==="SHJ"));assert.ok(values[3].some(x=>x.code==="LHR"));
 assert.equal(await lib.resolveWorldwideAirport("ZZZ"),null);assert.equal(calls,2);
});

test("Node runtime reads the actual deployed filesystem asset and preserves airport API contracts",async()=>{
 let reads=0;
 const pure={createWorldwideAirportResolver,validAirportIata,validAirportSearch,parseAirportIataQuery};
 const lib=loadTenderTs("src/lib/flights/worldwide-airports.server.ts",{"server-only":{},"node:fs/promises":{readFile:async(path,encoding)=>{reads++;assert.equal(path,join(process.cwd(),"public","reference","worldwide-airports.json"));return readFile(path,encoding);}},"node:path":{join},"./arrival-marketplace":pure},{globalThis:{},process:{env:{},cwd:()=>process.cwd()}});
 const result=await Promise.all(["CCU","BOM","GOI","HND","NRT","DXB"].map(code=>lib.resolveWorldwideAirport(code)));
 assert.deepEqual(result.map(x=>x.code),["CCU","BOM","GOI","HND","NRT","DXB"]);
 assert.deepEqual(result.map(x=>x.countryCode),["IN","IN","IN","JP","JP","AE"]);
 assert.equal(reads,1);
 // TYO is the Tokyo metropolitan code, not a scheduled commercial airport.
 assert.equal(await lib.resolveWorldwideAirport("TYO"),null);
 assert.ok((await lib.searchWorldwideAirports("Tokyo")).some(x=>x.code==="HND"));
 const detail=loadTenderTs("src/app/api/flights/airport/route.ts",{"@/lib/flights/arrival-marketplace":pure,"@/lib/flights/worldwide-airports.server":lib});
 const search=loadTenderTs("src/app/api/flights/airport-search/route.ts",{"@/lib/flights/arrival-marketplace":pure,"@/lib/flights/worldwide-airports.server":lib});
 for(const code of ["CCU","BOM","GOI","DXB"]){const res=await detail.GET(new Request("https://gthproglobal.com/api/flights/airport?iata="+code));assert.equal(res.status,200);assert.equal((await res.json()).airport.code,code);}
 assert.equal((await detail.GET(new Request("https://gthproglobal.com/api/flights/airport?iata=TYO"))).status,404);
 const sr=await search.GET(new Request("https://gthproglobal.com/api/flights/airport-search?q=Tokyo"));assert.equal(sr.status,200);assert.ok((await sr.json()).some(x=>x.code==="HND"));
 for(const path of ["src/app/flights/page.tsx","src/app/app/flights/page.tsx","src/app/transport/page.tsx","src/app/transport/book/[service]/page.tsx","src/components/flights/FlightArrivalMarketplace.tsx","src/components/flights/FlightPartnerComparison.tsx"])assert.match(read(path),/await resolveWorldwideAirport\(/,path);
 assert.equal(reads,1);
});
