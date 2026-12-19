import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
function load(path,imports={}){
  const mod={exports:{}};
  vm.runInNewContext(ts.transpileModule(read(path),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText,{
    module:mod,exports:mod.exports,URL,URLSearchParams,btoa,atob,
    require:name=>{if(name in imports)return imports[name];throw Error("Unexpected dependency "+name);}
  },{timeout:2000});
  return mod.exports;
}
// Assert the exact HTTPS origin as URL components, not a navigable URL literal.
function assertOrigin(url,host){
 const parsed=new URL(url);
 assert.equal(parsed.protocol,"https:");
 assert.equal(parsed.host,host);
 assert.equal(parsed.username,"");
 assert.equal(parsed.password,"");
}
const affiliate=load("src/lib/travel/partner-search.ts");
const hotelWhiteLabel=load("src/lib/travel/hotel-whitelabel.ts");
const routing=load("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":hotelWhiteLabel});
const reviewed=load("src/lib/travel/hotel-reviewed-destinations.ts",{"./hotel-routing":routing});
const hotels=load("src/lib/travel/klook-hotel-search.ts",{"./partner-search":affiliate,"./hotel-routing":routing});

test("Reviewed city hotel handoffs target supplier HOTEL category with existing campaign",()=>{
  for(const [city,path] of [
    ["Goa","/destination/c178-goa/3-hotel/"],
    ["Dubai","/en-IN/destination/c78-dubai/3-hotel/"],
    ["Tokyo","/destination/c28-tokyo/3-hotel/"],
    ["Singapore","/destination/c6-singapore/3-hotel/"]
  ]){
    const link=hotels.trackedHotelCityHref(city);
    assert.ok(link);
    const affiliateUrl=new URL(link);
    assertOrigin(affiliateUrl,"tp.media");
    for(const [field,value] of Object.entries({campaign_id:"137",marker:"417668",p:"4110",trs:"504342",sub_id:"gth_hotels_"+city.toLowerCase()}))
      assert.equal(affiliateUrl.searchParams.get(field),value);
    const target=new URL(affiliateUrl.searchParams.get("u"));
    assert.equal(target.hostname,"www.klook.com");
    assert.equal(target.pathname,path);
    assert.equal(target.searchParams.size,0);
  }
});
test("Worldwide routing preserves exact booking kind, never invents a Klook hotel result",()=>{
 const known=["Goa","Dubai","Singapore"];
 for(const city of known){
   const url=hotels.destinationHotelHref(city);
   assert.ok(url);
   const affiliateUrl=new URL(url);
   assertOrigin(affiliateUrl,"tp.media");
   assert.match(new URL(affiliateUrl.searchParams.get("u")).pathname,/\/3-hotel\/$/);
 }
 // Reviewed supplier Place IDs are the only direct Nuitee city results.
 for(const city of ["Mumbai","London","Tokyo"]){
   const target=hotels.destinationHotelHref(city);
   assert.ok(target);
   assertOrigin(target,"hotel.gthproglobal.com");
   assert.equal(new URL(target).pathname,"/hotels");
 }
 // No fake Klook category, supplier placeId or hotel match for unverified cities.
 for(const city of ["Kolkata","Paris","Abu Dhabi","Sydney"]){
   assert.equal(hotels.trackedHotelCityHref(city),null);
   const href=hotels.destinationHotelHref(city);
   assert.match(href,/^\/hotels\?view=booking&city=/);
   assert.equal(new URL(href,"https://gthproglobal.com").searchParams.get("city"),city);
 }
});
test("Country identity prevents cross-country destination mismatch",()=>{
  assert.equal(hotels.trackedHotelCityHref("Tokyo","IN"),null);
  assert.equal(hotels.trackedHotelCityHref("Singapore","JP"),null);
  assertOrigin(hotels.destinationHotelHref("Tokyo","JP"),"hotel.gthproglobal.com");
  assert.match(hotels.destinationHotelHref("Tokyo","US"),/^\/hotels\?/);
});
test("No invented city, arbitrary affiliate destination or fake exact hotel match",()=>{
  for(const city of ["evil.example","javascript:alert(1)","東京",42,null])assert.equal(hotels.trackedHotelCityHref(city),null);
  const booking=read("src/components/hotel/HotelBookingExperience.tsx");
  const page=read("src/app/hotels/page.tsx");
  assert.match(booking,/<NativeHotelSearch/);
  assert.match(booking,/cityAlternativeHref/);
  assert.match(page,/Search bookable hotels/);
  assert.match(page,/Search OSM directory/);
  assert.match(page,/The independent hotel directory did not respond/);
});

test("Local hotel discovery offers verified Kolkata category without changing primary booking",()=>{
 const href=hotels.localHotelAlternativeHref("Kolkata","IN");assert.ok(href);
 const tracking=new URL(href);assert.equal(tracking.hostname,"tp.media");
 const target=new URL(tracking.searchParams.get("u"));
 assertOrigin(target,"www.klook.com");
 assert.equal(target.pathname,"/destination/c271-kolkata/3-hotel/");
 assert.equal(target.search,"");assert.equal(target.hash,"");
 assert.equal(hotels.localHotelAlternativeHref("Kolkata","GB"),null);
 assert.equal(hotels.localHotelAlternativeHref("javascript:alert(1)","IN"),null);
 assert.equal(hotels.localHotelAlternativeHref("Goa","IN"),hotels.trackedHotelCityHref("Goa","IN"));
 assert.match(read("src/components/hotel/NearbyHotelDiscovery.tsx"),/localHotelAlternativeHref\(data.scope.city,data.scope.country\)/);
});

test("all 50 reviewed destinations preserve exact scoped identifiers and guest preferences",()=>{
 assert.equal(reviewed.HOTEL_DESTINATIONS.length,50);
 assert.equal(new Set(reviewed.HOTEL_DESTINATIONS.map(row=>row[2])).size,50);
 assert.equal(new Set(reviewed.HOTEL_DESTINATIONS.map(([city,country])=>city+"|"+country)).size,50);
 const now=new Date("2027-01-01T12:00:00Z");
 for(const [city,country,id] of reviewed.HOTEL_DESTINATIONS){
  const result=reviewed.resolveReviewedHotelRoute({destination:city,countryCode:country,checkIn:"2027-02-01",checkOut:"2027-02-05",occupancies:[{adults:2,children:[5]},{adults:1,children:[]}],currency:"GBP"},now);
  assert.equal(result.status,"ready",city);const u=new URL(result.url);assert.equal(u.pathname,"/hotels");assert.equal(u.searchParams.get("placeId"),id);assert.equal(u.searchParams.get("name"),city);assert.equal(u.searchParams.get("currency"),"GBP");assert.equal(u.searchParams.get("checkin"),"2027-02-01");assert.equal(u.searchParams.get("checkout"),"2027-02-05");assert.deepEqual(JSON.parse(atob(u.searchParams.get("occupancies"))),[{adults:2,children:[5]},{adults:1,children:[]}]);
  assert.equal(reviewed.resolveReviewedHotelRoute({destination:city,countryCode:"ZZ"},now).status,"unmapped");
 }
 assert.equal(reviewed.resolveReviewedHotelRoute({destination:"Rotherham",countryCode:"NL"},now).status,"unmapped");
 assert.equal(reviewed.resolveReviewedHotelRoute({destination:"Rotterdam",countryCode:"NL",placeId:"ChIJJ0AV2EEKeUgRAdZzBt6rT10"},now).status,"invalid");
});
