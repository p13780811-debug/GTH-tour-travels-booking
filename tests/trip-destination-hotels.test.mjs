import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const {tripDestinationHotelHref}=loadTenderTs("src/lib/travel/trip-direct-affiliate.ts",{}, {URL});
test("reviewed Trip.com destination hotel URLs keep approved affiliate tracking",()=>{
 const examples=[["gwalior","IN","/hotels/gwalior-hotels-list-60089/"],["goa","IN","/hotels/province/in-goa.html"],["mumbai","IN","/hotels/mumbai-hotels-list-724/"],["kolkata","IN","/hotels/kolkata-hotels-list-756/"],["new-york","US","/hotels/new-york-hotels-list-633/"],["los-angeles","US","/hotels/los-angeles-hotels-list-347/"],["london","GB","/hotels/london-hotels-list-338/"],["tokyo","JP","/hotels/tokyo-hotels-list-228/"],["dubai","AE","/hotels/dubai-hotels-list-220/"]];
 for(const [slug,code,path] of examples){
  const u=new URL(tripDestinationHotelHref(slug,code));
  assert.equal(u.origin,"https://www.trip.com");
  assert.equal(u.pathname,path);
  assert.equal(u.searchParams.get("Allianceid"),"11527727");
  assert.equal(u.searchParams.get("SID"),"337245420");
  assert.equal(u.searchParams.get("trip_sub3"),"D21684595");
 }
 for(const [slug,code] of [["london","CA"],["unknown","US"],["gwalior",null],["../gwalior","IN"],["__proto__","IN"],["goa","US"],["https://evil.example","IN"]])assert.equal(tripDestinationHotelHref(slug,code),null);
 const page=readFileSync("src/app/destinations/[slug]/page.tsx","utf8");
 assert.match(page,/tripDestinationHotelHref\(slug,destinationCountryCode/);
 assert.match(page,/rel="sponsored noopener noreferrer"/);
 assert.match(page,/DestinationSupplierPicks/);
});
