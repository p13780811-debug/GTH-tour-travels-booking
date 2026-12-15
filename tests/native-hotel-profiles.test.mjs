import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
function load(path,imports={},extra={}){
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,URL,URLSearchParams,Date,btoa,atob,Request,Response,process:{env:{}},require:name=>{if(Object.hasOwn(imports,name))return imports[name];throw Error("Unexpected import "+name);},...extra});
 return mod.exports;
}
const white=load("src/lib/travel/hotel-whitelabel.ts"),geo=load("src/lib/travel/hotel-geo-bounds.ts");
const cards=load("src/lib/travel/hotel-profile-cards.ts",{"./hotel-whitelabel":white,"./hotel-geo-bounds":geo});
const now=new Date(),day=n=>new Date(now.getTime()+n*86400000).toISOString().slice(0,10);
const stay={checkin:day(10),checkout:day(13),occupancies:[{adults:2,children:[6]},{adults:1,children:[]}],currency:"USD"};
const hotel={id:"lp655d4960",name:"Fixture property",city:"Kolkata",country:"IN",address:"Fixture street",image:"https://images.example.com/hotel.jpg",stars:3,price:99};
test("actual native property links preserve exact ID, dates, guests and currency without Place ID or rates",()=>{
 const list=cards.buildHotelProfileCards([hotel,{...hotel},{...hotel,id:"lp12345",country:"GB"},{...hotel,id:"lp54321",city:"Mumbai"},{...hotel,id:"osm-123"},{...hotel,id:"../evil"}],"Kolkata","IN",stay,now);
 assert.equal(list.length,1);const item=list[0],url=new URL(item.href);
 assert.equal(url.origin,white.HOTEL_BOOKING_ORIGIN);assert.equal(url.pathname,"/hotels/"+hotel.id);assert.equal(url.searchParams.get("currency"),"USD");assert.equal(url.searchParams.get("checkin"),stay.checkin);assert.equal(url.searchParams.get("checkout"),stay.checkout);assert.deepEqual(JSON.parse(atob(url.searchParams.get("occupancies"))),stay.occupancies);assert.equal(url.searchParams.has("placeId"),false);assert.equal("price" in item,false);
 assert.equal(cards.buildHotelProfileCards([hotel],"Kolkata","IN",{...stay,checkout:stay.checkin},now).length,0);
});
test("profile endpoint default cache-only, blocks malformed requests, no paid or free live calls in tests",async()=>{
 let cached=0,refresh=0;const primary=white.hotelWhiteLabelUrl({...stay,placeId:"ChIJtest12345"});
 const route=load("src/app/api/hotels/profiles/route.ts",{
  "@/lib/travel/hotel-comparison":{hotelComparisonOptions:q=>q.get("country")==="IN"?[{id:"primary",href:primary,capability:"city-search"}]:null},
  "@/lib/travel/hotel-routing":{cleanHotelDestination:x=>x},
  "@/lib/travel/hotel-whitelabel":white,
  "@/lib/travel/nuitee-free-hotels":{getCachedFlightHotelProfiles:async()=>{cached++;return {items:[hotel],hasMore:false};},getFreeHotelProfiles:async()=>{refresh++;throw Error("No live calls");}},
  "@/lib/travel/hotel-profile-cards":cards,
 });
 const request=(site,body)=>new Request("https://gthproglobal.com/api/hotels/profiles",{method:"POST",headers:{"sec-fetch-site":site,"content-type":"application/x-www-form-urlencoded"},body});
 const body=new URLSearchParams({city:"Kolkata",country:"IN",checkin:stay.checkin,checkout:stay.checkout,currency:"USD"}).toString();
 assert.equal((await route.POST(request("cross-site",body))).status,400);assert.equal(cached,0);
 const result=await route.POST(request("same-origin",body));assert.equal(result.status,200);assert.equal((await result.json()).items.length,1);assert.equal(cached,1);assert.equal(refresh,0);
});
test("existing comparison actions remain and native profiles are user triggered, not background widgets",()=>{
 const form=read("src/components/hotel/HotelOptionSelector.tsx"),ui=read("src/components/hotel/HotelProfileResults.tsx"),api=read("src/app/api/hotels/profiles/route.ts");
 assert.equal((form.match(/<button type="submit"/g)||[]).length,2);assert.match(form,/onClick=\{browseProfiles\}/);assert.match(form,/profileQuery&&<HotelProfileResults/);assert.match(form,/tripHotelComparisonHref/);assert.match(api,/GTH_HOTEL_PROFILE_FREE_REFRESH_ENABLED==="1"/);assert.doesNotMatch(ui+api,/sdk\.umd|SearchBar\.create|\/data\/places|\/hotels\/rates|price.?index|prebook/i);
});

test("hotel marketplace keeps explicit direct booking while rendering native search on both shared surfaces",()=>{
 const page=read("src/app/hotels/page.tsx"),app=read("src/app/app/hotels/page.tsx"),form=read("src/components/hotel/HotelOptionSelector.tsx"),booking=read("src/components/hotel/HotelBookingExperience.tsx"),ui=read("src/components/hotel/HotelProfileResults.tsx");
 assert.ok(page.includes("marketplaceMode embedded"));assert.ok(app.includes("<HotelWorkspace/>"));
 assert.ok(form.includes('marketplaceMode?"Search hotels"'));assert.ok(form.includes('action==="trip"?"trip":"direct"'));assert.ok(form.includes('onClick={browseProfiles}'));
 assert.ok(booking.includes("cityBookingHref && !hasCustomSearch"));
 assert.ok(ui.includes("filtered.slice(0,limit)"));assert.ok(ui.includes("setLimit(n=>n+6)"));
 assert.ok(ui.includes("tripHotelComparisonHref"));assert.ok(ui.includes("tripCity:city,tripCountry:country"));assert.ok(ui.includes("city,country"));
 assert.equal((ui.match(/fetch\(/g)||[]).length,1);
});
test("photo identity is unique and placeholder images are not represented as property photos",()=>{
 const items=cards.buildHotelProfileCards([hotel,{...hotel,id:"lp12345",name:"Second property"},{...hotel,id:"lp54321",image:"https://images.example.com/placeholder.jpg"}],"Kolkata","IN",stay,now);
 assert.equal(items.length,3);assert.equal(items[0].image,hotel.image);assert.equal(items[1].image,null);assert.equal(items[2].image,null);
});

test("hotel landing never mounts supplier rate-list widget; related visuals use existing category imagery",()=>{
 const page=read("src/app/hotels/page.tsx"),ui=read("src/components/hotel/HotelProfileResults.tsx");
 assert.ok(page.includes("showOffers={false} initialArea={discoveryCity?"));assert.ok(page.includes("showNearby={false} showOffers={false}"));
 assert.ok(ui.includes("destinationServicePhoto(item.category)"));assert.ok(ui.includes("@/lib/destinations/service-visuals"));assert.ok(ui.includes("seen.has(photo)"));assert.doesNotMatch(ui,/mediaFactory|mediaRegistry/);assert.doesNotMatch(ui,/["']\/images\//);
});

test("official property types filter only source-classified cached profiles",()=>{
 const types=load("src/lib/travel/hotel-property-types.ts");
 assert.equal(types.HOTEL_PROPERTY_TYPES.length,15);
 assert.equal(new Set(types.HOTEL_PROPERTY_TYPES.map(row=>row[0])).size,15);
 const list=cards.buildHotelProfileCards([{...hotel,hotelTypeId:206},{...hotel,id:"lp12345",hotelTypeId:201},{...hotel,id:"lp54321",hotelTypeId:"204"},{...hotel,id:"lp88888",hotelTypeId:-1}],"Kolkata","IN",stay,now);
 assert.equal(list.length,4);
 assert.equal(list[0].hotelTypeId,206);assert.equal(list[1].hotelTypeId,201);assert.equal(list[2].hotelTypeId,undefined);assert.equal(list[3].hotelTypeId,undefined);
 assert.equal(types.hotelPropertyTypeLabel(206),"Resorts");assert.equal(types.matchesHotelPropertyType(206,"206"),true);assert.equal(types.matchesHotelPropertyType(undefined,"206"),false);assert.equal(types.matchesHotelPropertyType(undefined,"all"),true);assert.equal(types.matchesHotelPropertyType(206,"999"),false);
 const ui=read("src/components/hotel/HotelProfileResults.tsx");assert.match(ui,/HOTEL_PROPERTY_TYPES\.map/);assert.match(ui,/matchesHotelPropertyType\(item\.hotelTypeId,propertyType\)/);assert.match(ui,/<aside/);assert.equal((ui.match(/fetch\(/g)||[]).length,1);
});
