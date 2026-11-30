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
const dayOffset=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const base={country:"IN",city:"Mumbai",start:dayOffset(10),end:dayOffset(13),adults:2,rooms:1,children:[],currency:"INR"};

test("Travel Find stays uses exact Nuitee White Label URL for reviewed city, dates and guests",()=>{
 const target=new URL(booking.connectedHotelBookingHref(base));
 assert.equal(target.origin,"https://hotel.gthproglobal.com");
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
   assert.equal(url.origin,"https://tp.media");
   const supplier=new URL(url.searchParams.get("u"));
   assert.equal(supplier.origin,"https://www.klook.com");
   assert.match(supplier.pathname,/\/3-hotel\/$/);
   assert.equal(supplier.searchParams.size,0);
 }
});

test("Unknown city goes straight to genuine Nuitee destination picker preserving valid dates, never fake inventory",()=>{
 const target=new URL(booking.connectedHotelBookingHref({...base,city:"Kolkata"}));
 assert.equal(target.origin,"https://hotel.gthproglobal.com");
 assert.equal(target.pathname,"/");
 assert.equal(target.searchParams.get("checkin"),base.start);
 assert.equal(target.searchParams.get("checkout"),base.end);
 assert.equal(target.searchParams.has("placeId"),false);
});

test("Missing dates allow genuine provider discovery; invalid, partial and stale dates never redirect",()=>{
 assert.equal(new URL(booking.connectedHotelBookingHref({...base,start:"",end:""})).origin,"https://hotel.gthproglobal.com");
 assert.equal(booking.connectedHotelBookingHref({...base,start:"",end:base.end}),null);
 assert.equal(booking.connectedHotelBookingHref({...base,start:dayOffset(-2),end:dayOffset(2)}),null);
 assert.equal(booking.connectedHotelBookingHref({...base,adults:0}),null);
 assert.equal(booking.connectedHotelBookingHref({...base,city:"https://evil.test"}),null);
});

test("Travel hotel tab reuses Nuitee SDK direct results; flights 12Go/Aviasales untouched",()=>{
 const src=read("src/components/travel/ConnectedTravelWorkspace.tsx");
 const sdk=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(src,/<HotelBookingExperience currency=\{draft.currency\} directHandoff \/>/);
 assert.match(src,/data-gth-travel-hotel-supplier="direct"/);
 assert.match(sdk,/LiteAPI\.SearchBar\.create/);
 assert.match(sdk,/hotelWidgetSearchParams\(payload, displayCurrency\)/);
 assert.match(sdk,/if \(directHandoff \|\| !window\.matchMedia\(embeddedResultsMedia\)\.matches\)/);
 assert.match(sdk,/window\.location\.assign\(hotelWhiteLabelUrl\(stay\)\)/);
 assert.match(src,/\/go\/marketplace\?/);
 assert.match(src,/connectedFlightHref/);
 assert.match(src,/{item==="flights"&&<>/);
 assert.match(src,/{item==="experiences"&&<>/);
 assert.doesNotMatch(src,/LiteAPI\.SearchBar\.create|HOTEL_WIDGET_SCRIPT|SUPABASE_SERVICE_ROLE_KEY|api\.liteapi\.travel/);
});

const tripAffiliate=load("src/lib/travel/trip-direct-affiliate.ts");
const marketplace=load("src/lib/travel/marketplace-hotel-handoff.ts",{"./hotel-routing":routing,"./klook-hotel-search":klook,"./trip-direct-affiliate":tripAffiliate});
test("marketplace sends mapped destinations directly to supplier listings",()=>{
 const call=city=>new URL(marketplace.marketplaceHotelHandoff(city,base.start,base.end,"2"));
 const m=call("Mumbai");assert.equal(m.hostname,"hotel.gthproglobal.com");assert.equal(m.searchParams.get("checkin"),base.start);assert.equal(m.searchParams.get("checkout"),base.end);
 assert.equal(JSON.parse(atob(m.searchParams.get("occupancies")))[0].adults,2);
 const g=call("goa");assert.equal(g.hostname,"tp.media");assert.equal(g.searchParams.get("u"),"https://www.klook.com/destination/c178-goa/3-hotel/");
 const k=call("Kolkata");assert.equal(k.searchParams.get("u"),"https://www.klook.com/destination/c271-kolkata/3-hotel/");
 const w=call("Gwalior");assert.equal(w.hostname,"www.trip.com");assert.equal(w.pathname,"/hotels/gwalior-hotels-list-60089/");assert.equal(w.searchParams.get("trip_sub3"),"D21684595");
 assert.equal(marketplace.marketplaceHotelHandoff("Goa",base.end,base.start,"2"),null);
 assert.equal(marketplace.marketplaceHotelHandoff("https://evil.example",base.start,base.end,"2"),null);
 const unknown=new URL(marketplace.marketplaceHotelHandoff("Unmapped City",base.start,base.end,"2"),"https://gthproglobal.com");
 assert.equal(unknown.pathname,"/app/hotels");assert.equal(unknown.searchParams.get("city"),"Unmapped City");assert.equal(unknown.searchParams.get("checkin"),base.start);
 assert.match(read("src/app/go/marketplace/route.ts"),/return redirect\(handoff\)/);
});
