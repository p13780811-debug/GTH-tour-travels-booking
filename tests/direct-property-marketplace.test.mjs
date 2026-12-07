import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
function load(path,imports={}){
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,URL,URLSearchParams,Date,atob,btoa,require:name=>{if(name in imports)return imports[name];throw Error(name);}},{timeout:3000});
 return mod.exports;
}
const rentumi=load("src/lib/travel/rentumi-demo-handoff.ts"),wl=load("src/lib/travel/hotel-whitelabel.ts"),m=load("src/lib/travel/direct-property-marketplace.ts",{"./rentumi-demo-handoff":rentumi,"./hotel-whitelabel":wl});
test("only reviewed pilots have first-party views and checkout",()=>{
 assert.deepEqual(Array.from(m.directProperties(),p=>p.id),["lp655d4960","lp242d15"]);
 for(const id of ["lp00000","constructor","__proto__","LP655D4960","digha"]) {assert.equal(m.directPropertyPageHref(id),null);assert.equal(m.directPropertyBookingHref(id,new URLSearchParams()),null);}
});
test("exact selection survives first-party page",()=>{
 const q=new URLSearchParams({checkin:"2027-01-15",checkout:"2027-01-18",adults:"2"});
 assert.equal(m.directPropertyBookingHref("lp655d4960",q),"https://gryfino.rentumi.pl/rezerwacje/?przyjazd=2027-01-15&wyjazd=2027-01-18&osoby=2&utm_source=gthproglobal&utm_medium=referral&gth_ref=GTH-DEMO-GRY-001");
 assert.equal(m.directPropertyPageHref("lp655d4960",q),"/hotels/direct/lp655d4960?checkin=2027-01-15&checkout=2027-01-18&adults=2&children=0");
});
test("marketplace navigation retains only selected stay values",()=>{
 assert.equal(m.directMarketplaceHref(new URLSearchParams("checkin=2027-01-15&checkout=2027-01-18&adults=2&email=x")),"/hotels/direct?checkin=2027-01-15&checkout=2027-01-18&adults=2&children=0");
});
test("room occupancy sums adults and children",()=>{
 const q=new URLSearchParams({occupancies:btoa(JSON.stringify([{adults:1,children:[4,8],rooms:2},{adults:2,children:[]}]))});
 const url=new URL(m.directPropertyBookingHref("lp242d15",q));assert.equal(url.searchParams.get("osoby"),"8");assert.equal(url.searchParams.has("occupancies"),false);
});
test("invalid duplicate selections and PII omitted",()=>{
 for(const q of ["checkin=2027-02-30&checkout=2027-03-03&adults=2&adults=3","checkin=2027-01-22&checkout=2027-01-20&occupancies=garbage","email=private%40example.test&redirect=https%3A%2F%2Fevil.test",""]){
 assert.deepEqual([...new URL(m.directPropertyBookingHref("lp655d4960",new URLSearchParams(q))).searchParams.keys()],["utm_source","utm_medium","gth_ref"]);}
});
test("direct CTA independent of inventory, shared responsive UI",()=>{
 assert.equal(new URL(m.directPropertyOtaHref("lp655d4960",new URLSearchParams())).pathname,"/hotels/lp655d4960");
 const page=read("src/app/hotels/direct/[id]/page.tsx");assert.match(page,/if\(!property\)notFound\(\)/);assert.match(page,/\{direct&&<div/);assert.match(page,/data-testid="direct-property-booking" href=\{direct\}/);assert.match(page,/\{ota&&<div/);assert.doesNotMatch(page,/fetch\(|inventory\.length|rooms\.length/);assert.match(page,/sm:grid-cols-2/);assert.match(page,/referrerPolicy="no-referrer"/);
 assert.match(read("src/app/hotels/page.tsx"),/href=\{directMarketplaceHref\(/);assert.match(read("src/components/hotel/NearbyHotelDiscovery.tsx"),/directPropertyPageHref\(hotel.id/);
});

test("exact existing GTH property IDs support opt-in demo preview without changing ordinary supplier redirects",()=>{
 for(const p of m.directProperties()){
  const normal=new URL(wl.hotelSupplierPathRedirect("/hotels/"+p.id,new URLSearchParams()));
  assert.equal(normal.origin,wl.HOTEL_BOOKING_ORIGIN);
  assert.equal(normal.pathname,"/hotels/"+p.id);
  assert.equal(wl.hotelSupplierPathRedirect("/hotels/"+p.id,new URLSearchParams("directPreview=1")),null);
  assert.notEqual(wl.hotelSupplierPathRedirect("/hotels/"+p.id,new URLSearchParams("directPreview=1&directPreview=1")),null);
  const alias=read("src/app/hotels/"+p.id+"/page.tsx");
  assert.match(alias,/hotelSupplierPathRedirect/);assert.match(alias,/return DirectPropertyPage/);assert.match(alias,/index:false,follow:false/);
 }
 assert.notEqual(wl.hotelSupplierPathRedirect("/hotels/lp00000",new URLSearchParams("directPreview=1")),null);
 assert.match(read("src/app/hotels/direct/[id]/page.tsx"),/name="directPreview" value="1"/);
});
