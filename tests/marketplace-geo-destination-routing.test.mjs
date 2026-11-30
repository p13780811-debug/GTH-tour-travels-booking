import test from "node:test";
import assert from "node:assert/strict";
import {marketplaceGeoResponse} from "../scripts/cloudflare-marketplace-geo.mjs";
import {tripFlightSearchHref} from "../src/lib/travel/trip-direct-affiliate.ts";
import {readFileSync} from "node:fs";
test("GeoIP only exposes trusted approximate metadata and never caches",async()=>{
 const request=new Request("https://www.gthproglobal.com/api/marketplace/geo",{headers:{"x-vercel-ip-city":"Fake","x-vercel-ip-country":"US"}});
 assert.deepEqual(await marketplaceGeoResponse(request).json(),{country:"",city:""});
 Object.defineProperty(request,"cf",{value:{country:"IN",city:"Mumbai",latitude:1,longitude:2}});
 const response=marketplaceGeoResponse(request);
 assert.deepEqual(await response.json(),{country:"IN",city:"Mumbai"});
 assert.match(response.headers.get("cache-control"),/no-store/);
});
test("Trip.com one-way fallback carries exact itinerary and existing tracking",()=>{
 const url=new URL(tripFlightSearchHref("BOM","JFK","2026-12-18","2",new Date("2026-12-01T00:00:00Z")));
 assert.equal(url.pathname,"/flights/showfarefirst");
 for(const [k,v] of Object.entries({dcity:"bom",acity:"jfk",ddate:"2026-12-18",quantity:"2",Allianceid:"11527727",SID:"337245420"}))assert.equal(url.searchParams.get(k),v);
 assert.equal(tripFlightSearchHref("BOM","BOM","2026-12-18","2",new Date("2026-12-01")),null);
});
test("legacy app destinations use stored rather than inferred country in web links",()=>{
 const s=readFileSync(new URL("../src/lib/mobile/destination-catalog.ts",import.meta.url),"utf8");
 assert.match(s,/fullSite:storedDestinationHref\(id,row.country\)/);
});
