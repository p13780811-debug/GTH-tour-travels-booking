import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {flightComparisonLinks,readFlightComparison,whiteLabelFlightHref,tripContextFromWhiteLabel,flightContextFromWhiteLabel,readFlightWorkspace} from "../src/lib/flights/partner-comparison.ts";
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
test("native in-page results on both surfaces with documented compact itineraries",()=>{
 const context=readFlightComparison(base,now).context;
 for(const surface of ["web","app"]){
  const target=url(whiteLabelFlightHref(context,surface,now));
  assert.equal(target.pathname,surface==="app"?"/app/flights":"/flights");
  assert.equal(target.searchParams.get("flightSearch"),"BOM1812GOI22123");
  assert.equal(target.hash,"#flight-search");
 }
 assert.equal(whiteLabelFlightHref({...context,destination:"BOM"},"web",now),null);
 const one=tripContextFromWhiteLabel("BOM2212BKK1",now);
 assert.equal(one.departDate,"2026-12-22");assert.equal(one.destination,"BKK");assert.equal(one.people,"1");
 for(const token of ["BOM2212BKK24121","BOM2212BKKc1","BOM3212BKK1","BOM2212BOM1","BOM2212BKK0","<script>"])assert.equal(tripContextFromWhiteLabel(token,now),null);
 assert.equal(tripContextFromWhiteLabel("BOM0201BKK1",now).departDate,"2027-01-02");
 const round=flightContextFromWhiteLabel("BOM2212BKK02011",now);assert.equal(round.departDate,"2026-12-22");assert.equal(round.returnDate,"2027-01-02");
 assert.equal(tripContextFromWhiteLabel("BOM2212BKK02011",now),null);
});
test("primary native search and results; explicit secondary and prefilled routes",()=>{
 assert.equal(readFlightWorkspace({},now).showForm,false);
 assert.equal(readFlightWorkspace({flightSearch:"BOM2212BKK1"},now).showForm,false);
 assert.equal(readFlightWorkspace({engine:"trip"},now).trip,true);
 assert.equal(readFlightWorkspace({origin:"BOM",destination:"BKK"},now).prefill,true);
 assert.ok(readFlightWorkspace(base,now).redirectHref);
 assert.match(readFlightWorkspace(base,now,"app").redirectHref,/^\/app\/flights\?/);
 assert.equal(readFlightWorkspace({...base,engine:"trip"},now).redirectHref,null);
 for(const path of ["../src/app/app/flights/page.tsx","../src/app/flights/page.tsx"]){
  const source=readFileSync(new URL(path,import.meta.url),"utf8");
  assert.match(source,/view\.showForm\?<FlightPartnerComparison[^]+:<AviasalesWhiteLabel/);
  assert.doesNotMatch(source,/FlightJourneyServices|FlightServiceShortcuts|NuiteeFlightHandoff|GTHTransportSearchWidget|useAlternative/);
 }
 const tabs=readFileSync(new URL("../src/components/flights/FlightSupplierTabs.tsx",import.meta.url),"utf8");
 assert.match(tabs,/>Compare Fares(?: ↗)?<\/a>/);
 assert.match(tabs,/>Search Flights<\/a>/);
 assert.doesNotMatch(tabs,/>[^<]*(?:Aviasales|Trip\.com)[^<]*<\/a>/i);
 assert.match(tabs,/target="_blank" rel="noopener noreferrer sponsored"/);
 assert.doesNotMatch(tabs,/12Go|Nuitée|twelveGo|nuitee/);
});

test("itinerary form is disabled until its controlled airport fields hydrate",()=>{
 const gate=readFileSync(new URL("../src/components/flights/FlightSearchFormGate.tsx",import.meta.url),"utf8");
 const form=readFileSync(new URL("../src/components/flights/FlightPartnerComparison.tsx",import.meta.url),"utf8");
 assert.match(gate,/useSyncExternalStore\(subscribe,\(\)=>true,\(\)=>false\)/);
 assert.match(gate,/<fieldset disabled=\{!ready\} aria-busy=\{!ready\}/);
 assert.match(form,/<FlightSearchFormGate>[^]+<\/FlightSearchFormGate>/);
 assert.match(form,/if\(href\)redirect\(href\)/);
});

test("host flight UI has neutral customer copy and central theme actions",()=>{
 const tabs=readFileSync(new URL("../src/components/flights/FlightSupplierTabs.tsx",import.meta.url),"utf8");
 const form=readFileSync(new URL("../src/components/flights/FlightPartnerComparison.tsx",import.meta.url),"utf8");
 const widget=readFileSync(new URL("../src/components/flights/AviasalesWhiteLabel.tsx",import.meta.url),"utf8");
 assert.match(tabs,/gth-btn-gold/);
 assert.match(form,/className="gth-btn-gold self-end"/);
 assert.doesNotMatch(form,/"Search Trip\.com flights"|on Trip\.com/);
 assert.match(widget,/node\.classList\.add\("gth-btn-gold"\)/);
 assert.match(widget,/widgetObserver\.disconnect\(\)/);
 assert.match(widget,/window\.cancelAnimationFrame\(themeFrame\)/);
 assert.match(tabs,/flightSearch:nativeToken/);
 assert.match(widget,/node\.classList\.remove\("gth-btn-gold"\)/);
 assert.match(widget,/attributeFilter: \["aria-label", "type", "class"\]/);
 assert.doesNotMatch(tabs+form+widget,/style=\{|(?:bg|text|border)-\[#[0-9a-f]+\]|\.style\.setProperty\(/i);
});
