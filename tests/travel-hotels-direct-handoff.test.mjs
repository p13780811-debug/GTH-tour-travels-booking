import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
function load(path,imports={}){
  const mod={exports:{}};
  vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022
  }}).outputText,{
    module:mod,exports:mod.exports,Date,URL,URLSearchParams,btoa,atob,
    require:name=>{if(name in imports)return imports[name];throw Error("Unreviewed dependency "+name);}
  },{timeout:3000});
  return mod.exports;
}
const whiteLabel=load("src/lib/travel/hotel-whitelabel.ts");
const routing=load("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":whiteLabel});
const partner=load("src/lib/travel/partner-search.ts");
const klook=load("src/lib/travel/klook-hotel-search.ts",{"./partner-search":partner,"./hotel-routing":routing});
const booking=load("src/lib/travel/connected-hotel-handoff.ts",{
 "./hotel-whitelabel":whiteLabel,"./hotel-routing":routing,"./klook-hotel-search":klook,
});
// Assert the actual URL identity, not a generic supplier booking destination.
// Preserve exact HTTPS origin checks and additionally reject userinfo.
function assertHttpsOrigin(url,host){
 assert.equal(url.protocol,"https:");
 assert.equal(url.host,host);
 assert.equal(url.username,"");
 assert.equal(url.password,"");
}
const dayOffset=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const base={country:"IN",city:"Mumbai",start:dayOffset(10),end:dayOffset(13),adults:2,rooms:1,children:[],currency:"INR"};

test("Travel Find stays uses exact Nuitee White Label URL for reviewed city, dates and guests",()=>{
 const target=new URL(booking.connectedHotelBookingHref(base));
 assertHttpsOrigin(target,"hotel.gthproglobal.com");
 assert.equal(target.pathname,"/hotels");
 assert.equal(target.searchParams.get("placeId"),"ChIJwe1EZjDG5zsRaYxkjY_tpF0");
 assert.equal(target.searchParams.get("checkin"),base.start);
 assert.equal(target.searchParams.get("checkout"),base.end);
 assert.equal(target.searchParams.get("currency"),"INR");
 assert.equal(JSON.parse(atob(target.searchParams.get("occupancies")))[0].adults,2);
 assert.equal(target.searchParams.has("city"),false,"never send unsupported city strings as supplier place IDs");
});

test("Goa and Dubai Travel handoff opens hotel-only affiliate category, not second GTH page",()=>{
 for(const [city,country] of [["Goa","IN"],["Dubai","AE"]]){
   const url=new URL(booking.connectedHotelBookingHref({...base,city,country}));
   assertHttpsOrigin(url,"tp.media");
   const supplier=new URL(url.searchParams.get("u"));
   assertHttpsOrigin(supplier,"www.klook.com");
   assert.match(supplier.pathname,/\/3-hotel\/$/);
   assert.equal(supplier.searchParams.size,0);
 }
});

test("Unknown city goes straight to genuine Nuitee destination picker preserving valid dates, never fake inventory",()=>{
 const target=new URL(booking.connectedHotelBookingHref({...base,city:"Kolkata"}));
 assertHttpsOrigin(target,"hotel.gthproglobal.com");
 assert.equal(target.pathname,"/");
 assert.equal(target.searchParams.get("checkin"),base.start);
 assert.equal(target.searchParams.get("checkout"),base.end);
 assert.equal(target.searchParams.has("placeId"),false);
});

test("Missing dates allow genuine provider discovery; invalid, partial and stale dates never redirect",()=>{
 assertHttpsOrigin(new URL(booking.connectedHotelBookingHref({...base,start:"",end:""})),"hotel.gthproglobal.com");
 assert.equal(booking.connectedHotelBookingHref({...base,start:"",end:base.end}),null);
 assert.equal(booking.connectedHotelBookingHref({...base,start:dayOffset(-2),end:dayOffset(2)}),null);
 assert.equal(booking.connectedHotelBookingHref({...base,adults:0}),null);
 assert.equal(booking.connectedHotelBookingHref({...base,city:"https://evil.test"}),null);
});

test("Travel hotel tab reuses Nuitee SDK direct results; flights 12Go/Aviasales untouched",()=>{
 const src=read("src/components/travel/ConnectedTravelWorkspace.tsx");
 const sdk=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(src,/<TravelStaySearch trip=\{draft\} countries=\{countries\}/);
 assert.doesNotMatch(src,/<HotelBookingExperience/);
 assert.match(src,/data-gth-travel-hotel-supplier="direct"/);
 assert.match(sdk,/<NativeHotelSearch/);
 assert.match(sdk,/<NativeHotelSearch/);
 assert.doesNotMatch(sdk,/srcDoc|loadSearch/);
 assert.match(sdk,/hotelWhiteLabelUrl\(selectedStay\)/);
 assert.match(src,/\/go\/marketplace\?/);
 assert.match(src,/connectedFlightHref/);
 assert.match(src,/{item==="flights"&&<>/);
 assert.match(src,/{item==="experiences"&&<>/);
 assert.doesNotMatch(src,/LiteAPI\.SearchBar\.create|HOTEL_WIDGET_SCRIPT|SUPABASE_SERVICE_ROLE_KEY|api\.liteapi\.travel/);
});

const tripAffiliate=load("src/lib/travel/trip-direct-affiliate.ts");
const marketplace=load("src/lib/travel/marketplace-hotel-handoff.ts",{"../router/deepLinkFactory":load("src/lib/router/deepLinkFactory.ts"),"./hotel-routing":routing,"./klook-hotel-search":klook,"./trip-direct-affiliate":tripAffiliate});
test("marketplace sends mapped destinations directly to supplier listings",()=>{
 const call=city=>new URL(marketplace.marketplaceHotelHandoff(city,base.start,base.end,"2"),"https://gthproglobal.com");
 const m=call("Mumbai");assert.equal(m.hostname,"hotel.gthproglobal.com");assert.equal(m.searchParams.get("checkin"),base.start);assert.equal(m.searchParams.get("checkout"),base.end);
 assert.equal(JSON.parse(atob(m.searchParams.get("occupancies")))[0].adults,2);
 for(const city of ["goa","Kolkata","Gwalior"]){const u=call(city);assert.equal(u.origin,"https://gthproglobal.com");assert.equal(u.pathname,"/app/hotels");assert.equal(u.searchParams.get("city")?.toLowerCase(),city.toLowerCase());assert.equal(u.searchParams.get("checkin"),base.start);assert.equal(u.searchParams.get("adults"),"2");}
 assert.equal(marketplace.marketplaceHotelHandoff("Goa",base.end,base.start,"2"),null);
 assert.equal(marketplace.marketplaceHotelHandoff("https://evil.example",base.start,base.end,"2"),null);
 const unknown=new URL(marketplace.marketplaceHotelHandoff("Unmapped City",base.start,base.end,"2"),"https://gthproglobal.com");
 assert.equal(unknown.pathname,"/app/hotels");assert.equal(unknown.searchParams.get("city"),"Unmapped City");assert.equal(unknown.searchParams.get("checkin"),base.start);
 assert.match(read("src/app/go/marketplace/route.ts"),/return redirect\(handoff\)/);
});

test("one Travel hotel search, compact shared currency and isolated supplier controls",()=>{
 const travel=read("src/components/travel/ConnectedTravelWorkspace.tsx"),widget=read("src/components/hotel/WorldwideStayWidget.tsx"),css=read("src/components/travel/ConnectedTravelWorkspace.module.css");
 assert.equal((travel.match(/<TravelStaySearch /g)||[]).length,1);
 assert.doesNotMatch(travel,/<HotelBookingExperience/);
 assert.match(widget,/initialMode="worldwide"/);
 assert.doesNotMatch(widget,/onSearchClick\s*:|window\.location\.assign\(|\/api\/hotels\/booking/);
 assert.match(read("src/components/hotel/HotelOptionSelector.tsx"),/useState\(!profileMode\)/);
 assert.match(widget,/w-auto! max-w-32/);
 assert.match(css,/:not\(\[data-gth-worldwide-stay-search\] \*\)/);
 assert.match(read("src/app/transport/page.tsx"),/travel\?["']\+hotelParams\.toString\(\)/);
});

test("official SearchBar mount has responsive sizing without intercepting supplier navigation",()=>{
 const widget=read("src/components/hotel/WorldwideStayWidget.tsx"),css=read("src/components/hotel/NuiteeHotelsListWidget.module.css"),travel=read("src/components/travel/ConnectedTravelWorkspace.module.css");
 assert.match(widget,/styles\.searchMount/);
 assert.match(css,/\.searchMount\s*\{[^}]*width:\s*100%[^}]*overflow:\s*visible/);
 assert.match(css,/@media \(max-width: 767px\)/);
 assert.match(css,/\.searchMount > :where\(div, form, iframe\)[^{]*\{[^}]*max-width:\s*100%/);
 assert.match(travel,/\.plan\[data-gth-travel-hotel-supplier="direct"\][^{]*\{[^}]*padding-inline:8px/);
 assert.doesNotMatch(widget,/onSearchClick\s*:/);
});
