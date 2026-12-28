import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const white=loadTenderTs("src/lib/travel/hotel-whitelabel.ts",{}, {URL,URLSearchParams,atob,btoa});
const trip=loadTenderTs("src/lib/travel/trip-direct-affiliate.ts",{}, {URL});
const {tripHotelComparisonHref}=loadTenderTs("src/lib/travel/hotel-trip-comparison.ts",{"./hotel-whitelabel":white,"./trip-direct-affiliate":trip},{URL,URLSearchParams,atob,btoa});
const now=new Date("2026-12-08T00:00:00Z");
const params=(city="Dubai",country="AE")=>new URLSearchParams({city,country,checkin:"2026-12-16",checkout:"2026-12-19",currency:"USD"});
const primary=(party=[{adults:2,children:[]}])=>white.HOTEL_BOOKING_ORIGIN+"/?"+new URLSearchParams({checkin:"2026-12-16",checkout:"2026-12-19",currency:"USD",occupancies:btoa(JSON.stringify(party))});
test("Trip comparison uses reviewed city identity, identical selected dates and affiliate tracking",()=>{
 for(const [city,country,id] of [["Dubai","AE","220"],["Tokyo","JP","228"],["London","GB","338"],["Kolkata","IN","756"],["Mumbai","IN","724"],["Cape Town","ZA","683"],["Singapore","SG","73"],["Bengaluru","IN","1355"],["Digha","IN","60072"]]){
  const u=new URL(tripHotelComparisonHref(params(city,country),primary(),now));
  assert.equal(u.protocol,"https:");assert.equal(u.hostname,"www.trip.com");assert.equal(u.port,"");assert.equal(u.username,"");assert.equal(u.password,"");assert.equal(u.pathname,"/hotels/list");assert.equal(u.searchParams.get("city"),id);
  assert.equal(u.searchParams.get("checkin"),"2026/12/16");assert.equal(u.searchParams.get("checkout"),"2026/12/19");
  assert.equal(u.searchParams.get("adult"),"2");assert.equal(u.searchParams.get("crn"),"1");assert.equal(u.searchParams.get("curr"),"USD");
  assert.equal(u.searchParams.get("Allianceid"),"11527727");assert.equal(u.searchParams.get("SID"),"337245420");assert.equal(u.searchParams.get("trip_sub3"),"D21684595");
 }
});
test("no guessed city, mismatched dates, child loss, unsupported room party or foreign origin",()=>{
 for(const [city,country] of [["Dubai","IN"],["Lyon","FR"],["Goa","IN"]])assert.equal(tripHotelComparisonHref(params(city,country),primary(),now),null);
 const missing=params();missing.delete("checkout");assert.equal(tripHotelComparisonHref(missing,primary(),now),null);
 const wrong=params();wrong.set("checkin","2026-12-17");assert.equal(tripHotelComparisonHref(wrong,primary(),now),null);
 assert.equal(tripHotelComparisonHref(params(),primary([{adults:2,children:[6]}]),now),null);
 assert.equal(tripHotelComparisonHref(params(),primary([{adults:1,children:[]},{adults:1,children:[]}]),now),null);
 assert.equal(tripHotelComparisonHref(params(),"https://example.invalid/",now),null);
});
test("single booking card contains the actual comparison form, direct search and safe fallback",()=>{
 const ui=readFileSync("src/components/hotel/HotelOptionSelector.tsx","utf8"),booking=readFileSync("src/components/hotel/HotelBookingExperience.tsx","utf8");
 assert.match(ui,/value="trip"/);assert.match(ui,/tripHotelComparisonHref\(params,primary.href\)/);assert.match(ui,/if\(trip\)\{window.location.assign\(trip\)/);
 assert.match(ui,/setComparisonFallback\(true\)/);assert.match(ui,/value="direct"/);
 assert.equal((ui.match(/<button type="submit"/g)||[]).length,2);assert.doesNotMatch(ui,/Show booking options|Find rooms for selected stay|Compare ways to book a stay/);
 assert.match(booking,/!children && showSearch && !cityBookingHref/);
 assert.match(booking,/\{children\}\s*\{!compact && !children && <aside/);
});

test("saved destinations keep separate exact booking and comparison targets",()=>{
 const globals={URL,URLSearchParams,atob,btoa};
 const routing=loadTenderTs("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":white},globals);
 const catalogue=loadTenderTs("src/lib/travel/hotel-reviewed-destinations.ts",{"./hotel-routing":routing},globals);
 for(const [city,country,placeId] of catalogue.HOTEL_DESTINATIONS){
  const q=params(city,country);
  const stay=catalogue.resolveReviewedHotelRoute({destination:city,countryCode:country,checkIn:q.get("checkin"),checkOut:q.get("checkout"),currency:"USD",adults:"2",rooms:"1"},now);
  assert.equal(stay.status,"ready",city);
  const primaryUrl=new URL(stay.url);
  assert.equal(primaryUrl.origin,white.HOTEL_BOOKING_ORIGIN);
  assert.equal(primaryUrl.searchParams.get("placeId"),placeId);
  const listing=new URL(trip.tripDestinationHotelHref(city.toLowerCase().replaceAll(" ","-"),country));
  assert.equal(listing.protocol,"https:");
  assert.equal(listing.host,"www.trip.com");
  assert.equal(listing.username+listing.password,"");
  const target=tripHotelComparisonHref(q,stay.url,now);
  if(listing.pathname.includes("/province/")){
   assert.equal(target,null);
   assert.equal(trip.tripRegionHotelHref(city,country),listing.href);
   continue;
  }
  assert.equal(trip.tripRegionHotelHref(city,country),null);
  const comparison=new URL(target);
  assert.equal(comparison.origin,listing.origin);
  assert.equal(comparison.searchParams.get("city"),listing.pathname.match(/-list-(\d+)\//)[1]);
  assert.equal(comparison.searchParams.get("curr"),"USD");
  assert.equal(comparison.searchParams.get("searchWord"),city+", "+country);
 }
});
