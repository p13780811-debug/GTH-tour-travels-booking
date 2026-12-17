import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const read=path=>readFileSync(path,"utf8");
const flight=loadTenderTs("src/lib/flights/partner-comparison.ts");
const cleanLinkPlace=value=>typeof value==="string"&&/^[\p{L}\p{N} .,'’-]{2,100}$/u.test(value)?value.trim():null;
const linkDate=value=>{const n=Date.parse(value+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:NaN;};
const transport=loadTenderTs("src/lib/travel/transport-marketplace-context.ts",{"../router/deepLinkFactory":{cleanLinkPlace,linkDate,cleanLinkCurrency:()=>null,cleanLinkLocale:()=>null}});
const white=loadTenderTs("src/lib/travel/hotel-whitelabel.ts",{},{btoa,atob});
const routing=loadTenderTs("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":white},{btoa,atob});
const reviewed=loadTenderTs("src/lib/travel/hotel-reviewed-destinations.ts",{"./hotel-routing":routing},{btoa,atob});
const {GET}=loadTenderTs("src/app/home-search/route.ts",{"@/lib/router/deepLinkFactory":{cleanLinkPlace,linkDate},"@/lib/flights/partner-comparison":flight,"@/lib/travel/transport-marketplace-context":transport,"@/lib/travel/hotel-audience":{HOTEL_COUNTRIES:reviewed.HOTEL_DESTINATIONS.map(([,code])=>({code}))},"@/lib/travel/hotel-reviewed-destinations":reviewed});
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const request=params=>GET(new Request("https://example.test/home-search?"+new URLSearchParams(params)));
test("homepage sends validated searches to fixed existing routes",()=>{
 for(const [mode,params,path] of [
  ["stays",{city:"Mumbai",country:"IN",checkin:day(4),checkout:day(6),adults:"2"},"/hotels"],
  ["flights",{origin:"BOM",destination:"DXB",departDate:day(5),people:"2"},"/flights"],
  ["transport",{service:"train",from:"Mumbai",to:"Pune",date:day(5),people:"2"},"/transport"],
  ["estate",{q:"Mumbai"},"/real-estate"],["tenders",{q:"Kolkata"},"/tender"],["tickets",{q:"Wankhede"},"/tickets"]
 ]){
  const response=request({mode,...params});assert.equal(response.status,303);const target=new URL(response.headers.get("location"),"https://example.test");assert.equal(target.pathname,path);assert.equal(target.origin,mode==="stays"?white.HOTEL_BOOKING_ORIGIN:"https://example.test");assert.equal(response.headers.get("cache-control"),"no-store");
 }
});
test("homepage rejects unsafe or invalid requests",()=>{
 for(const params of [{mode:"bad"},{mode:"estate",q:"<script>"},{mode:"tickets",q:"Mumbai",redirect:"evil"},{mode:"flights",origin:"BOM",destination:"BOM",departDate:day(4),people:"2"},{mode:"stays",city:"Mumbai",country:"IN",checkin:day(6),checkout:day(4),adults:"2"},{mode:"transport",service:"train",from:"Mumbai",to:"Mumbai",date:day(5),people:"2"}])assert.equal(request(params).status,400);
 assert.equal(GET(new Request("https://example.test/home-search?mode=tickets&q=Mumbai&q=Delhi")).status,400);
});
test("six-category mobile and desktop console remains homepage-only and uses the same validated search route",()=>{
 const ui=read("src/components/home/HomepageSearchConsole.tsx");
 const hero=read("src/components/home/HomepageHero.tsx");
 const css=read("src/components/home/FlagshipHome.module.css");
 const tabs=ui.split("const tabs = [")[1].split("] as const")[0];
 assert.deepEqual([...tabs.matchAll(/id:"([^"]+)"/g)].map(m=>m[1]),["stays","flights","transport","estate","tenders","tickets"]);
 assert.match(ui,/aria-pressed=\{mode===id\}/);
 assert.match(ui,/onModeChange\(id\)/);
 assert.match(ui,/action="\/home-search"/);
 assert.match(ui,/min-h-12/);
 assert.match(ui,/className=\{styles\.dockSurface\}/);
 assert.doesNotMatch(ui,/gth-glass-strong/);
 assert.match(css,/\.site \.dockSurface \{[^}]*background:linear-gradient[^}]*backdrop-filter:blur\(calc\(var\(--blur-lg\) - 2px\)\) saturate\(185%\)/);
 assert.match(ui,/Where would you like to go\?/);
 assert.match(css,/\[data-gth-worldwide-stay-search\] \{[^}]*color-scheme:light !important;[^}]*--text:var\(--gth-navy-deep\)/);
 assert.doesNotMatch(ui,/style=\{\{|text-white|bg-black|text-yellow-500/);
 assert.match(hero,/<HomepageSearchConsole countries=\{countries\} mode=\{mode\} onModeChange=\{select\}/);
 assert.match(read("src/components/home/FlagshipHome.tsx"),/<HomepageHero countries=\{HOTEL_COUNTRIES\}/);
 assert.match(css,/\.dockTabs \{[^}]*grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
 assert.match(css,/\.dockTabs \{ grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/\.marketGold \{[^}]*background:var\(--gold\); color:var\(--gth-navy-deep\)/);
 assert.match(read("src/components/home/DiscoveryRail.tsx"),/overflow-x-auto/);
});
test("mapped homepage stay opens exact hosted results with dates and currency",()=>{
 const response=request({mode:"stays",city:"Kolkata",country:"IN",checkin:day(5),checkout:day(8),adults:"3",currency:"USD"});
 const url=new URL(response.headers.get("location"));assert.equal(response.status,303);assert.equal(url.origin,white.HOTEL_BOOKING_ORIGIN);assert.equal(url.searchParams.get("placeId"),"ChIJZ_YISduC-DkRvCxsj-Yw40M");assert.equal(url.searchParams.get("checkin"),day(5));assert.equal(url.searchParams.get("checkout"),day(8));assert.equal(url.searchParams.get("currency"),"USD");assert.equal(url.searchParams.get("adults"),"3");
});

test("saved hotel search reuses the native accessible city selector with automatic country selection",()=>{
 const home=read("src/components/home/HomepageSearchConsole.tsx"),travel=read("src/app/travel/TravelStaySearch.tsx"),hotel=read("src/components/hotel/HotelOptionSelector.tsx"),field=read("src/components/mobile/MarketplacePlaceField.tsx");
 for(const source of [home,travel,hotel]){assert.match(source,/HOTEL_DESTINATIONS\.map/);assert.match(source,/extraPlaces=\{reviewedHotelPlaces\}/);}
 assert.match(home,/onPlaceChange=\{place=>setCountry/);assert.match(travel,/country:place\?\.countryCode/);
 assert.match(field,/mergeMarketplacePlaces\(reviewed,localMarketplacePlaces/);
 assert.doesNotMatch(home+travel,/ctx\.api\.places\.search|\/v3\.0\/data\/places/);
});

test("worldwide booking keeps the official SDK direct navigation and the saved form is limited to reviewed IDs",()=>{
 const widget=read("src/components/hotel/WorldwideStayWidget.tsx"),home=read("src/components/home/HomepageSearchConsole.tsx"),field=read("src/components/mobile/MarketplacePlaceField.tsx"),hotel=read("src/components/hotel/HotelOptionSelector.tsx");
 assert.match(widget,/sdk\.SearchBar\.create\(\{selector:/);
 assert.doesNotMatch(widget,/onSearchClick\s*:|window\.location\.assign\(|\/api\/hotels\/booking/);
 assert.match(home,/extraPlaces=\{reviewedHotelPlaces\} reviewedOnly/);
 assert.match(field,/if\(reviewedOnly\|\|picked/);
 assert.doesNotMatch(hotel,/if\(confirmedFallback\)|press Find rooms again/);
 const response=request({mode:"stays",city:"Varanasi",country:"IN",checkin:day(5),checkout:day(8),adults:"2",currency:"INR"});
 assert.equal(response.status,400);
});

test("home stay is country-bound and carries exact rooms, dates and party",()=>{
 const base={mode:"stays",city:"Kolkata",country:"IN",checkin:day(5),checkout:day(8),adults:"3",rooms:"2",currency:"USD"};
 const target=new URL(request(base).headers.get("location"));
 assert.equal(target.origin,white.HOTEL_BOOKING_ORIGIN);
 assert.equal(target.searchParams.get("placeId"),reviewed.findHotelDestination("Kolkata","IN")[2]);
 for(const key of ["currency","adults","rooms","checkin","checkout"])assert.equal(target.searchParams.get(key),base[key]);
 assert.deepEqual(JSON.parse(atob(target.searchParams.get("occupancies"))).map(r=>r.adults),[2,1]);
 const hills=new URL(request({...base,city:"Darjeeling"}).headers.get("location"));
 assert.equal(hills.origin,white.HOTEL_BOOKING_ORIGIN);
 assert.equal(hills.searchParams.get("placeId"),"ChIJuwH1TGUu5DkRKnDUeVlVdUE");
 for(const patch of [{city:"Kalimpong"},{city:"London",country:"CA"},{city:"Mumbai",country:"US"},{country:"US"},{rooms:"4"},{rooms:"0"},{rooms:"-1"},{checkin:day(-1)},{currency:"usd"},{placeId:"injected"}]){
   assert.equal(request({...base,...patch}).status,400);
 }
});

test("homepage stays preserve the reviewed destination and exact White Label ID",()=>{
 for(const [city,country,placeId] of reviewed.HOTEL_DESTINATIONS){
  const response=request({mode:"stays",city,country,checkin:day(4),checkout:day(6),adults:"2",rooms:"1",currency:"INR"});
  const url=new URL(response.headers.get("location"));
  assert.equal(url.origin+url.pathname,white.HOTEL_BOOKING_ORIGIN+"/hotels",city);
  assert.equal(url.searchParams.get("placeId"),placeId,city);
  assert.equal(url.searchParams.get("name"),city);
  assert.equal(url.searchParams.get("currency"),"INR");
 }
});
