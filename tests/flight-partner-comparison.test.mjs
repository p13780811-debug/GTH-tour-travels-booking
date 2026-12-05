import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {flightComparisonLinks,readFlightComparison} from "../src/lib/flights/partner-comparison.ts";
const base={compare:"1",origin:"BOM",destination:"GOI",departDate:"2026-12-18",returnDate:"2026-12-22",people:"3",currency:"INR"};
const now=new Date("2026-12-04T00:00:00Z");
const url=href=>new URL(href,"https://www.gthproglobal.com");

test("same verified itinerary survives both flight surfaces and Aviasales handoff",()=>{
 const r=readFlightComparison(base,now);
 assert.equal(r.valid,true);
 for(const surface of ["web","app"]){
  const links=flightComparisonLinks(r.context,surface);
  const avia=url(links.aviasales);
  assert.equal(avia.pathname,"/go/marketplace");
  assert.deepEqual(Object.fromEntries(avia.searchParams),{mode:"flights",surface,from:"BOM",to:"GOI",start:"2026-12-18",end:"2026-12-22",people:"3",currency:"INR"});
  const alternate=url(links.otherSurface);
  assert.equal(alternate.pathname,surface==="web"?"/app/flights":"/flights");
  assert.deepEqual(Object.fromEntries(alternate.searchParams),base);
 }
});
test("12Go uses only verified pairs, with an honest no-route alternative",()=>{
 for(const [origin,destination,city] of [["BOM","GOI","Mumbai"],["GOI","BOM","Goa"],["BKK","CNX","Bangkok"],["CNX","BKK","Chiang Mai"]]){
  const link=url(flightComparisonLinks(readFlightComparison({...base,origin,destination},now).context,"web").twelveGo);
  assert.equal(link.pathname,"/go/transport/search");
  assert.equal(link.searchParams.get("mode"),"flight");
  assert.equal(link.searchParams.get("from"),city);
  assert.equal(link.searchParams.get("date"),base.departDate);
  assert.equal(link.searchParams.get("people"),base.people);
  assert.equal(link.searchParams.has("returnDate")||link.searchParams.has("currency"),false);
 }
 for(const destination of ["GOX","SFO"])assert.equal(flightComparisonLinks(readFlightComparison({...base,destination},now).context,"app").twelveGo,null);
});
test("invalid dates, repeated fields and unsafe inputs do not enable itinerary handoffs",()=>{
 for(const mutations of [{origin:"BOM&x=1"},{destination:"BOM"},{departDate:"2026-11-30"},{departDate:"2026-12-35"},{returnDate:"2026-12-18"},{people:"9"},{currency:["INR","USD"]},{currency:"ZZZ"},{origin:["BOM","LHR"]}]){
  assert.equal(readFlightComparison({...base,...mutations},now).valid,false);
 }
 assert.equal(readFlightComparison({...base,returnDate:"",currency:""},now).valid,true);
});
test("one default search on both surfaces, existing Aviasales results remain reachable",()=>{
 for(const path of ["../src/app/app/flights/page.tsx","../src/app/flights/page.tsx"]){
  const source=readFileSync(new URL(path,import.meta.url),"utf8");
  assert.equal(source.match(/<FlightPartnerComparison /g)?.length,1);
  assert.match(source,/<AviasalesWhiteLabel /);
  assert.match(source,/useAlternative\s*=\s*isResultsView\s*\|\|\s*query.engine\s*===\s*"legacy"/);
  assert.doesNotMatch(source,/GTHTransportSearchWidget|NuiteeFlightHandoff|Search another flight network/);
 }
 const component=readFileSync(new URL("../src/components/flights/FlightPartnerComparison.tsx",import.meta.url),"utf8");
 const tabs=readFileSync(new URL("../src/components/flights/FlightSupplierTabs.tsx",import.meta.url),"utf8");
 assert.match(component,/<FlightSupplierTabs[\s\S]+<form method="GET"/);
 assert.match(component,/tripCom:context.returnDate\?null:tripFlightSearchHref/);
 assert.match(component,/does not quote live fares/);
 assert.match(tabs,/role="tablist"/);
 assert.match(tabs,/role="tab"/);
 assert.match(tabs,/role="tabpanel"/);
 assert.match(tabs,/target="_blank" rel="noopener noreferrer sponsored"/);
 assert.match(tabs,/Powered by 12Go/);
 assert.match(tabs,/No verified regional flight link/);
 assert.match(tabs,/id!=="nuitee"\?ready\[id\]:null/);
 assert.doesNotMatch(tabs,/HOTEL_BOOKING_ORIGIN|nuitee\.link\/|Klook|price from|Book now/i);
});

test("flight comparison prevents pre-hydration changes to the itinerary",()=>{
 const tabs=readFileSync(new URL("../src/components/flights/FlightSupplierTabs.tsx",import.meta.url),"utf8");
 assert.match(tabs,/useSyncExternalStore\(subscribeToHydration,\(\)=>true,\(\)=>false\)/);
 assert.match(tabs,/<fieldset disabled=\{!interactive\}[^>]+aria-busy=\{!interactive\}[\s\S]*\{children\}<\/fieldset>/);
 assert.match(tabs,/role="tab" disabled=\{!interactive\}/);
});
