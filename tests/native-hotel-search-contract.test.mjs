import test from "node:test";import assert from "node:assert/strict";import {readFileSync,existsSync} from "node:fs";
import {createRequire} from "node:module";
import {renderToStaticMarkup} from "react-dom/server";
import vm from "node:vm";
import ts from "typescript";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("hosted hotel search never mounts the failing embedded SDK or proxy",()=>{
 const source=read("src/components/hotel/NativeHotelSearch.tsx"),wrapper=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(source,/hotelWhiteLabelSearchUrl\(currency\)/);
 assert.match(source,/candidate\.origin===HOTEL_BOOKING_ORIGIN/);
 assert.match(source,/<a href=\{target\}/);
 assert.doesNotMatch(source,/sdk\.SearchBar\.create|mountNuiteePlacesTransport|XMLHttpRequest|<iframe|fetch\(/);
 assert.match(wrapper,/<NativeHotelSearch/);assert.doesNotMatch(wrapper,/srcDoc|searchDocument|searchFrame|loadSearch|nativeSearch/);
 assert.match(read("src/app/hotels/page.tsx"),/searchPath=\{workspacePath\} directHandoff/);
 assert.match(read("src/app/app/hotels/page.tsx"),/<HotelWorkspace\/>/);
 const travel=read("src/components/travel/ConnectedTravelWorkspace.tsx");
 assert.match(travel,/<TravelStaySearch trip=\{draft\}/);
 assert.doesNotMatch(travel,/<HotelBookingExperience/);
 const loader=read("src/components/hotel/nuitee-sdk.ts");
 assert.match(loader,/initialized.has\(sdk\)/);assert.match(loader,/initialized.add\(sdk\)/);
 assert.match(loader,/if\(retry&&script\)/);assert.match(loader,/if\(pending\)/);
});
 
// Exercise the actual component and actual existing routing helpers. No
// supplier SDK, HTTP response, browser navigation or React mock is installed.
const require=createRequire(import.meta.url);
function load(path,imports={}){
 const mod={exports:{}};
 const code=ts.transpileModule(read(path),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,
  esModuleInterop:true,
 }}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,URL,URLSearchParams,Date,btoa,atob,
  require:name=>Object.hasOwn(imports,name)?imports[name]:require(name)},{timeout:2000});
 return mod.exports;
}
const whiteLabel=load("src/lib/travel/hotel-whitelabel.ts");
const routing=load("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":whiteLabel});
const Search=load("src/components/hotel/NativeHotelSearch.tsx",{
 "@/lib/travel/hotel-whitelabel":whiteLabel,"@/lib/travel/hotel-routing":routing,
}).default;
const currency=load("src/lib/travel/hotel-currency.ts");
const widget=load("src/components/hotel/WorldwideStayWidget.tsx",{
 "./nuitee-sdk":{loadNuiteeSdk(){throw Error("Unexpected SDK call during server rendering");},initializeNuiteeSdk(){throw Error("Unexpected SDK initialization");}},
 "./NuiteeHotelsListWidget.module.css":{supplier:"supplier",searchMount:"searchMount"},
 "@/lib/travel/hotel-currency":currency,"@/lib/travel/hotel-routing":routing,
});
function href(props){
 const html=renderToStaticMarkup(require("react").createElement(Search,props));
 const match=html.match(/<a href="([^"]+)"/);
 assert.ok(match,"actual rendered Find rooms anchor");
 assert.match(html,/Find rooms/);assert.doesNotMatch(html,/<iframe|<script|<input|<form/);
 return new URL(match[1].replaceAll("&amp;","&"));
}
test("rendered hosted search uses the fixed supplier, allowed language and currency",()=>{
 for(const currency of ["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY","invalid"]){
  const url=href({currency});
  assert.equal(url.origin,whiteLabel.HOTEL_BOOKING_ORIGIN);
  assert.equal(url.pathname,"/");
  assert.equal(url.searchParams.get("language"),"en");
  assert.equal(url.searchParams.get("currency"),currency==="invalid"?"INR":currency);
 }
});
test("worldwide hosted search remains a one-click, currency-preserving alternative to the limited saved form",()=>{
 const React=require("react");
 const saved=React.createElement("form",{"aria-label":"Saved destinations"});
 for(const mode of ["worldwide","saved"]){
  const html=renderToStaticMarkup(React.createElement(widget.default,{initialMode:mode,initialCurrency:"GBP",fallback:saved}));
  const match=html.match(/<a href="([^"]+)" data-gth-worldwide-booking-link="true"[^>]*>Open worldwide booking site<\/a>/);
  assert.ok(match,"genuine hosted link visible in both widget modes");
  assert.match(html,/aria-haspopup="dialog"[^>]*>Search stays worldwide/);
  assert.doesNotMatch(html,/<iframe/,"no supplier page fetch before interaction");
  if(mode==="worldwide"){
   assert.doesNotMatch(html,/data-gth-worldwide-stay-search/,"inline SDK requires explicit interaction");
   assert.ok(match.index<html.indexOf("Use inline search"));
   assert.ok(match.index<html.indexOf("Search saved destinations"));
   assert.ok(html.indexOf("Search stays worldwide")<match.index);
  }
  const url=new URL(match[1].replaceAll("&amp;","&"));
  assert.equal(url.href,routing.hotelWhiteLabelSearchUrl("GBP"));
  assert.equal(url.searchParams.has("placeId"),false,"never invent a destination ID");
  if(mode==="saved"){
   assert.ok(match.index<html.indexOf('<form aria-label="Saved destinations"'));
   assert.match(match[0],/gth-btn-gold/);
  }else assert.doesNotMatch(html,/<form aria-label="Saved destinations"/);
 }
 const hosted=renderToStaticMarkup(React.createElement(widget.default,{initialMode:"saved",fallbackKind:"hosted",initialCurrency:"GBP",fallback:React.createElement(Search,{currency:"GBP"})}));
 assert.equal((hosted.match(/<a href=/g)||[]).length,1,"single contextual hosted fallback, not duplicated");
 const selector=read("src/components/hotel/HotelOptionSelector.tsx");
 assert.match(selector,/<WorldwideBookingLink currency=\{hotelCurrency\(defaultCurrency\)\} primary=\{sdkUnavailable\}/);
 assert.match(selector,/if\(!sdkUnavailable\)setWorldwideMode\(true\)/,"unknown cities must not repeatedly remount a known-failed SDK");
});
test("reviewed stay context survives the hosted handoff; unsafe overrides fail closed",()=>{
 const now=new Date(),start=new Date(now.getTime()+10*86400000).toISOString().slice(0,10),end=new Date(now.getTime()+14*86400000).toISOString().slice(0,10);
 const choice=routing.resolveHotelRoute({destination:"Mumbai",countryCode:"IN",checkIn:start,checkOut:end,currency:"USD",occupancies:[{adults:2,children:[6]},{adults:1,children:[]}]},now);
 assert.equal(choice.status,"ready");
 const selected=href({currency:"USD",href:choice.url});
 assert.equal(selected.href,choice.url);
 assert.equal(selected.searchParams.get("checkin"),start);
 assert.equal(selected.searchParams.get("checkout"),end);
 assert.equal(selected.searchParams.get("placeId"),"ChIJwe1EZjDG5zsRaYxkjY_tpF0");
 assert.deepEqual(JSON.parse(atob(selected.searchParams.get("occupancies"))),[{adults:2,children:[6]},{adults:1,children:[]}]);
 const fallback=routing.hotelWhiteLabelSearchUrl("USD");
 for(const unsafe of ["https://example.invalid/", "javascript:alert(1)",choice.url+"&currency=EUR",choice.url+"&redirect=bad",choice.url+"#fragment",choice.url.replace("language=en","language=fr"),choice.url.replace("currency=USD","currency=GBP"),choice.url.replace("/hotels?","/checkout?")]){
  assert.equal(href({currency:"USD",href:unsafe}).href,fallback);
 }
});
test("obsolete places route and XHR interceptor are removed, all entry points share the hosted booking component",()=>{
 for(const path of ["src/app/api/hotels/places-search/route.ts","src/components/hotel/nuitee-places-transport.ts"])assert.equal(existsSync(new URL("../"+path,import.meta.url)),false,path);
 assert.match(read("src/app/hotels/page.tsx"),/<HotelBookingExperience/);
 assert.match(read("src/app/app/hotels/page.tsx"),/import HotelWorkspace from "\.\.\/\.\.\/hotels\/page"/);
 assert.match(read("src/app/travel/page.tsx"),/<ConnectedTravelEntry/);
 const travel=read("src/components/travel/ConnectedTravelWorkspace.tsx");
 assert.match(travel,/<TravelStaySearch/);
 assert.match(read("src/app/travel/TravelStaySearch.tsx"),/<WorldwideStayWidget/);
 assert.match(read("src/components/home/HomepageSearchConsole.tsx"),/<WorldwideStayWidget/);
 assert.match(read("src/components/hotel/HotelOptionSelector.tsx"),/<WorldwideStayWidget/);
 assert.match(read("src/components/hotel/HotelBookingExperience.tsx"),/<WorldwideStayWidget/);
});

test("static app hotel shell and booking panel read the same browser URL context",()=>{
 const hook=read("src/components/hotel/useHotelSearchParams.ts");
 assert.match(hook,/useSearchParams\(\)/);
 assert.match(hook,/window\.location\.search/);
 assert.match(hook,/useSyncExternalStore\(subscribe,browserQuery/);
 assert.match(read("src/app/hotels/page.tsx"),/const params = useHotelSearchParams\(\)/);
 assert.match(read("src/components/hotel/HotelBookingExperience.tsx"),/const query = useHotelSearchParams\(\)/);
 assert.match(read("src/app/app/hotels/page.tsx"),/force-static/);
});
