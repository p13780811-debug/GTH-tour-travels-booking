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


import {createWorldwideAirportResolver,airportPoint,arrivalDistanceKm,nearbyArrivalAirports,selectArrivalHotels,selectArrivalPhotoRail,nextArrivalDay} from "../src/lib/flights/arrival-marketplace.ts";
const dxb={code:"DXB",name:"Dubai International Airport",city:"Dubai",countryCode:"AE",lat:25.24979,lon:55.370992};
const goi={code:"GOI",name:"Dabolim",city:"Goa",countryCode:"IN",lat:15.380062,lon:73.833328};
const gox={code:"GOX",name:"Manohar",city:"Mopa",countryCode:"IN",lat:15.744257,lon:73.860625};
test("arrival scope uses exact airport identity, never a city or invalid token",()=>{
 const resolver=createWorldwideAirportResolver([[dxb.code,dxb.name,dxb.city,dxb.countryCode,dxb.lat,dxb.lon]]);
 assert.deepEqual(resolver.get("DXB"),dxb);
 for(const code of ["Dubai","dxb","DXB&country=IN",["DXB"],"UNKNOWN"])assert.equal(resolver.get(code),null);
 assert.throws(()=>createWorldwideAirportResolver([["DXB","Dubai","Dubai","AE",91,0]]));
 assert.equal(nearbyArrivalAirports(goi,[goi,gox,dxb])[0].airport.code,"GOX");
 assert.equal(nearbyArrivalAirports(dxb,[goi,gox]).length,0);
 assert.equal(arrivalDistanceKm(airportPoint(dxb),null,55),null);
});
test("airport hotel records are distance-ranked, scoped and deduplicated; city fallback never mislabels proximity",()=>{
 const profile=(id,lat,lon,city="Dubai",country="AE")=>({id,name:id+" hotel",latitude:lat,longitude:lon,city,country,address:"Test address",image:null});
 const point=airportPoint(dxb);
 const response={scope:{country:"AE",city:"Dubai",page:1},available:true,nearby:[profile("far",25.10,55.2),profile("near",point.lat+.01,point.lon),profile("closest",point.lat,point.lon),profile("wrong",point.lat,point.lon,"Dubai","IN"),profile("unknown",null,null)],items:[profile("near",point.lat,point.lon),profile("unrelated",25.1,55.2,"Abu Dhabi")]};
 const parsed=selectArrivalHotels(response,dxb);
 assert.deepEqual(parsed.nearby.map(h=>h.id),["closest","near"]);
 assert.deepEqual(parsed.city.map(h=>h.id),["far","unknown"]);
 assert.equal(selectArrivalHotels({...response,scope:{...response.scope,country:"IN"}},dxb),null);
 const unknownPoint={...dxb,lat:NaN};
 const fallback=selectArrivalHotels(response,unknownPoint);
 assert.equal(fallback.nearby.length,0);
 assert.ok(fallback.city.every(h=>h.distanceKm===null));
 assert.equal(nextArrivalDay("2026-12-31"),"2027-01-01");
 assert.equal(nextArrivalDay("2026-02-31"),"");
});
test("both flight surfaces share arrival marketplace and sticky summary without altering native widget",()=>{
 for(const path of ["../src/app/flights/page.tsx","../src/app/app/flights/page.tsx"]){
  const source=readFileSync(new URL(path,import.meta.url),"utf8");
  assert.match(source,/<FlightStickySearch/);
  assert.match(source,/<FlightArrivalMarketplace context=\{arrivalContext\}/);
  assert.match(source,/isResultsView\?decodedArrival:/);
  assert.match(source,/<AviasalesWhiteLabel/);
 }
 const source=readFileSync(new URL("../src/components/flights/FlightStickySearch.tsx",import.meta.url),"utf8");
 assert.match(source,/sticky z-30/);
 assert.match(source,/ResizeObserver/);
 assert.match(source,/Edit search/);
 const arrival=readFileSync(new URL("../src/components/flights/FlightArrivalMarketplace.tsx",import.meta.url),"utf8");
 assert.match(arrival,/partnerSearchHref\("transfers",destination\)/);
 assert.match(arrival,/partnerSearchHref\("cars",destination\)/);
 assert.match(arrival,/\/flights\/out\/airhelp/);
 assert.match(arrival,/\/flights\/out\/compensair/);
});

test("photo-only rail is bounded, distinct and does not mix city fallback with measured airport stays",()=>{
 const hotel=(id,image)=>({id,image,name:id,city:"Dubai",country:"AE",address:"",distanceKm:1});
 const image=n=>"https://static.example.com/"+n+".jpg";
 const data={nearby:[hotel("1",image(1)),hotel("duplicate",image(1)),hotel("2",image(2)),hotel("3",image(3)),hotel("4",image(4)),hotel("5",image(5)),hotel("6",image(6)),hotel("7",image(7)),hotel("missing",null)],city:[hotel("city",image(9))],partial:false};
 assert.deepEqual(selectArrivalPhotoRail(data).items.map(x=>x.id),["1","2","3","4","5","6"]);
 assert.equal(selectArrivalPhotoRail(data).kind,"nearby");
 assert.deepEqual(selectArrivalPhotoRail(data,[image(1)]).items.map(x=>x.id),["2","3","4","5","6","7"]);
 assert.equal(selectArrivalPhotoRail(data,[1,2,3,4,5,6,7].map(image)).kind,"city");
 assert.deepEqual(selectArrivalPhotoRail(null).items,[]);
});
test("flight cross-sells restore original full service cards and existing hotel rail",()=>{
 const rail=readFileSync(new URL("../src/components/flights/FlightAirportHotels.tsx",import.meta.url),"utf8");
 const services=readFileSync(new URL("../src/components/flights/FlightArrivalMarketplace.tsx",import.meta.url),"utf8");
 assert.match(rail,/IntersectionObserver/);
 assert.match(rail,/rootMargin:"0px"/);
 assert.match(rail,/if\(!visible\)return/);
 assert.match(rail,/data-flight-hotel-rail/);
 assert.match(rail,/snap-x snap-mandatory/);
 assert.match(rail,/loading="lazy"/);
 assert.match(rail,/onError=\{\(\)=>setFailedPhotos/);
 assert.match(services,/data-flight-addon-strip/);
 assert.equal((services.match(/<article\b/g)||[]).length,4);
 assert.doesNotMatch(services,/<img|<Image|fetch\(/);
});


test("arrival rail is scroll gated and has no retry or live hotel search",()=>{
 const source=readFileSync(new URL("../src/components/flights/FlightAirportHotels.tsx",import.meta.url),"utf8");
 assert.match(source,/api\/flights\/arrival-hotels/);assert.match(source,/inView&&scrolled/);assert.doesNotMatch(source,/Hotel profiles could not be checked|setRetry|api\/hotels\/discovery/);
 const route=readFileSync(new URL("../src/app/api/flights/arrival-hotels/route.ts",import.meta.url),"utf8");
 assert.match(route,/getCachedFlightHotelProfiles/);assert.match(route,/crawler\.test/);assert.doesNotMatch(route,/getFreeHotelProfiles|readHotelContent|api\.liteapi\.travel|price.?index|data\/places|hotels\/rates/i);
 const worker=readFileSync(new URL("../scripts/cloudflare-hotel-content.mjs",import.meta.url),"utf8");assert.ok(worker.indexOf('if(cacheOnly==="1")')<worker.indexOf("if(!await this.reserve())"));
 const sticky=readFileSync(new URL("../src/components/flights/FlightStickySearch.tsx",import.meta.url),"utf8");assert.match(sticky,/position:"fixed"/);assert.match(sticky,/Compare Fares/);assert.match(sticky,/<div ref=\{anchor\} className="hidden md:block"/);
});


import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
test("flight arrival route resolves five global airports and degrades safely without supplier calls",async()=>{
 const rows=JSON.parse(readFileSync(new URL("../src/data/worldwide-airports.json",import.meta.url),"utf8"));
 const resolver=createWorldwideAirportResolver(rows),arrival=await import("../src/lib/flights/arrival-marketplace.ts");
 const bounds=loadTenderTs("src/lib/travel/hotel-geo-bounds.ts"),images=loadTenderTs("src/lib/travel/hotel-source-image.ts");
 let calls=0,dbCalls=0,mode="normal";
 const db={from(table){dbCalls++;const filters={};const query={select(){return this},eq(key,value){filters[key]=value;return this},in(key,value){filters[key]=value;return this},not(){return this},order(){return this},limit(){return this},abortSignal(){return this},then(resolve,reject){const city=(filters.city||filters.name)[0],country=filters.country_code;return Promise.resolve({error:mode==="429"?{message:"fixture limit"}:null,data:mode==="empty"||mode==="429"?[]:table==="hotels"?[{id:"12345678-1234-1234-1234-123456789012",name:"Fixture hotel",city,country_code:country,address:"Fixture",image_url:"https://images.example.com/hotel.jpg"}]:[{name:city,country_code:country,nuitee_place_id:"ChIJfixtureOnly"}]}).then(resolve,reject)}};return query}};
 const handler=loadTenderTs("src/app/api/flights/arrival-hotels/route.ts",{"@/lib/flights/worldwide-airports.server":{resolveWorldwideAirport:resolver.get},"@/lib/flights/arrival-marketplace":arrival,"@/lib/travel/nuitee-free-hotels":{getCachedFlightHotelProfiles:async()=>{calls++;if(mode==="429")throw Error("429");return {items:[],hasMore:false}}},"@/lib/supabase/travel-public-client":{createTravelPublicClient:()=>db},"@/lib/supabase/public-client":{createAnonymousPublicClient:()=>null},"@/lib/travel/hotel-source-image":images,"@/lib/travel/hotel-geo-bounds":bounds});
 const request=(iata,ua="Mozilla/5.0")=>new Request("https://www.gthproglobal.com/api/flights/arrival-hotels?iata="+iata,{headers:{"user-agent":ua}});
 for(const [code,city,country] of [["RTM","Rotterdam","NL"],["DXB","Dubai","AE"],["LHR","London","GB"],["AKL","Auckland","NZ"],["CCU","Kolkata","IN"]]){
  const res=await handler.GET(request(code)),body=await res.json();assert.equal(res.status,200);assert.deepEqual(body.scope,{country,city,page:1});assert.equal(body.placeId,"ChIJfixtureOnly");assert.equal(arrival.selectArrivalPhotoRail(arrival.selectArrivalHotels(body,resolver.get(code))).items.length,1);assert.match(res.headers.get("cache-control"),/s-maxage=604800/);
 }
 for(const value of ["rtm","RTM&iata=DXB","%3Cscript%3E"])assert.equal((await handler.GET(request(value))).status,400);
 const count=calls,dbCount=dbCalls;const bot=await handler.GET(request("RTM","Googlebot"));assert.equal((await bot.json()).items.length,0);assert.equal(calls,count);assert.equal(dbCalls,dbCount);
 for(const state of ["empty","429"]){mode=state;const res=await handler.GET(request("RTM")),body=await res.json();assert.equal(res.status,200);assert.equal(body.available,true);assert.equal(body.items.length,0);assert.match(res.headers.get("cache-control"),/s-maxage=300/);}
});
test("Trip.com flight hotel handoffs preserve known city identity and validated stay parameters",()=>{
 const {tripArrivalHotelHref}=loadTenderTs("src/lib/travel/trip-direct-affiliate.ts");const now=new Date("2026-12-07T00:00:00Z");
 for(const [city,country,id] of [["Rotterdam","NL","718"],["Dubai","AE","220"],["London","GB","338"],["Auckland","NZ","678"],["Kolkata","IN","756"]]){const url=new URL(tripArrivalHotelHref(city,country,"2026-12-16","2026-12-17","1","1","EUR",now));assert.equal(url.hostname,"www.trip.com");assert.equal(url.searchParams.get("city"),id);assert.equal(url.searchParams.get("checkin"),"2026/12/16");assert.equal(url.searchParams.get("checkout"),"2026/12/17");assert.equal(url.searchParams.get("adult"),"1");assert.ok(url.searchParams.get("Allianceid"));}
 assert.equal(tripArrivalHotelHref("Rotterdam","NL","2026-02-31","2026-12-17","1","1","EUR",now),null);
 assert.equal(tripArrivalHotelHref("<script>","NL","2026-12-16","2026-12-17","1","1","EUR",now),null);
});


test("shared sticky flight summary and its spacer are desktop-only",()=>{
 const source=readFileSync(new URL("../src/components/flights/FlightStickySearch.tsx",import.meta.url),"utf8");
 assert.match(source,/<div ref=\{anchor\} className="hidden md:block" style=\{pinned\?/);
 assert.match(source,/if\(!anchor\.current\?\.getClientRects\(\)\.length\)\{setPinned\(null\);setOffset\(0\);return;\}/);
 assert.match(source,/position:"fixed"/);
 assert.match(source,/window\.addEventListener\("resize",schedule\)/);
 assert.match(source,/href=\{edit\}[^>]+>.*Edit search<\/a>/);
 assert.match(source,/href=\{compare\}[^>]+>Compare Fares<\/a>/);
 for(const route of ["../src/app/flights/page.tsx","../src/app/app/flights/page.tsx"]){
  const page=readFileSync(new URL(route,import.meta.url),"utf8");
  assert.match(page,/<FlightStickySearch/);
  assert.match(page,/<FlightSupplierTabs/);
 }
});

test("PR326 exact arrival handoff and four original service cards on both surfaces",async()=>{
 const partner=loadTenderTs("src/lib/travel/partner-search.ts");
 const factory=await import("../src/lib/router/deepLinkFactory.ts");
 const catalog=loadTenderTs("src/lib/tours/destination-partner-catalog.ts",{
  "server-only":{},"../router/deepLinkFactory":factory,"@supabase/supabase-js":{},
  "next/cache":{unstable_cache:fn=>fn},"@/lib/travel/partner-search":partner,
  "@/lib/travel/cruise-provider-search":{GETYOURGUIDE_PARTNER_ID:"fixture"}
 });
 const jsx=(type,props)=>({type,props});
 const rows=JSON.parse(readFileSync(new URL("../src/data/worldwide-airports.json",import.meta.url),"utf8"));
 const resolver=createWorldwideAirportResolver(rows);
 const {flightArrivalActivitiesHref,default:Marketplace}=loadTenderTs("src/components/flights/FlightArrivalMarketplace.tsx",{
  "react/jsx-runtime":{jsx,jsxs:jsx,Fragment:"fragment"},"next/link":{default:"link"},
  "lucide-react":{},"@/lib/flights/worldwide-airports.server":{resolveWorldwideAirport:async code=>resolver.get(code),nearbyWorldwideAirports:async()=>[]},
  "@/lib/travel/nuiteeAirportDirectory":{airportByCode:()=>null},"@/lib/travel/partner-search":partner,
  "@/lib/tours/destination-partner-catalog":catalog,"@/lib/router/deepLinkFactory":factory,
  "@/lib/travel/transport-marketplace-context":loadTenderTs("src/lib/travel/transport-marketplace-context.ts",{"../router/deepLinkFactory":factory}),
  "./FlightAirportHotels":{default:"hotel-rail"}
 });
 const target=href=>{const tracked=new URL(href);assert.equal(tracked.hostname,"tp.media");assert.equal(tracked.searchParams.get("marker"),"417668");assert.equal(tracked.searchParams.get("campaign_id"),"137");const url=new URL(tracked.searchParams.get("u"));assert.equal(url.hostname,"www.klook.com");return url;};
 assert.equal(target(flightArrivalActivitiesHref(resolver.get("DPS"))).pathname,"/en-IN/destination/c8-bali/1-things-to-do/");
 assert.equal(target(flightArrivalActivitiesHref(resolver.get("DXB"))).pathname,"/en-IN/destination/c78-dubai/1-things-to-do/");
 assert.equal(target(flightArrivalActivitiesHref(resolver.get("RTM"))).searchParams.get("query"),"Rotterdam Netherlands tours and activities");
 assert.equal(target(flightArrivalActivitiesHref({code:"YXU",city:"London",countryCode:"CA",name:"London"})).searchParams.get("query"),"London Canada tours and activities");
 assert.equal(flightArrivalActivitiesHref(null),null);
 assert.equal(flightArrivalActivitiesHref({code:"DPS",city:"Bali",countryCode:"<script>"}),null);
 const find=(node,predicate)=>Array.isArray(node)?node.flatMap(n=>find(n,predicate)):node&&typeof node==="object"?[...(predicate(node)?[node]:[]),...find(node.props?.children,predicate)]:[];
 for(const surface of ["web","app"]){
  const tree=await Marketplace({surface,context:{origin:"CCU",destination:"DPS",departDate:"2026-12-16",returnDate:"",people:"1",currency:"INR"}});
  assert.equal(find(tree,n=>n.type==="article").length,4);
  const [link]=find(tree,n=>n.type==="a"&&n.props?.href===flightArrivalActivitiesHref(resolver.get("DPS")));
  assert.ok(link);assert.equal(link.props.target,"_blank");assert.equal(link.props.rel,"noopener noreferrer sponsored");
  assert.equal(find(tree,n=>n.type==="hotel-rail").length,1);
  assert.equal(find(await Marketplace({surface,context:null}),n=>n.type==="hotel-rail").length,0);
 }
});

test("published airport catalogues contain exact supplier IDs and different original photographs",()=>{
 const index=JSON.parse(readFileSync("src/data/airport-hotel-catalogues.json","utf8"));
 const airports=createWorldwideAirportResolver(JSON.parse(readFileSync("src/data/worldwide-airports.json","utf8")));
 for(const iata of ["DMK","RTM"])assert.ok(index.includes(iata));
 assert.equal(index.length,new Set(index).size);
 for(const iata of index){
  const airport=airports.get(iata),raw=JSON.parse(readFileSync("public/data/airport-hotels/"+iata+".json","utf8"));
  assert.equal(raw.iata,iata);
  assert.equal(raw.scope.country,airport.countryCode);
  assert.equal(raw.scope.city,airport.city);
  for(const row of raw.items){
   assert.match(row.id,/^lp[0-9a-f]{5,32}$/);
   assert.equal(row.country,airport.countryCode);
   assert.equal(new URL(row.image).protocol,"https:");
  }
  const catalog=selectArrivalHotels(raw,airport);
  const rail=selectArrivalPhotoRail(null,[],catalog);
  assert.ok(rail.items.length>0 && rail.items.length<=6);
  if(iata==="DMK" || iata==="RTM"){
   assert.equal(rail.kind,"nearby");assert.equal(rail.items.length,6);
   assert.ok(rail.items.every(row=>row.distanceKm>=0&&row.distanceKm<=10));
   assert.equal(selectArrivalPhotoRail(null,[rail.items[0].image],catalog).items.length,6);
  }
  assert.equal(new Set(rail.items.map(h=>h.id)).size,rail.items.length);
  assert.equal(new Set(rail.items.map(h=>h.image.split("?")[0])).size,rail.items.length);
 }
});

test("undated shortcuts allow discovery only and never create bookable dates",()=>{
 for(const surface of ["web","app"]){
  for(const destination of ["BKK","LHR","DXB","RTM","AKL"]){
   const query={origin:"CCU",destination,people:"2",currency:"USD"};
   const view=readFlightWorkspace(query,now,surface);
   assert.equal(view.shortcut,true);
   assert.equal(view.valid,false);
   assert.equal(view.context.departDate,"");
   assert.equal(view.redirectHref,null);
   assert.equal(whiteLabelFlightHref(view.context,surface,now),null);
   for(const bad of [{origin:destination},{destination:["BKK"]},{people:"0"},{currency:"AAA"},{departDate:"invalid"},{returnDate:"2027-01-02"},{flightSearch:"invalid"},{compare:"1"}]){
    assert.equal(readFlightWorkspace({...query,...bad},now,surface).shortcut,false);
   }
  }
 }
});
