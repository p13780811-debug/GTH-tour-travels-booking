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
test("Legacy Trip.com URL pattern is not eligible for automated itinerary handoff",()=>{
 const url=new URL(tripFlightSearchHref("BOM","JFK","2026-12-18","2",new Date("2026-12-01T00:00:00Z")));
 assert.equal(url.pathname,"/flights/showfarefirst");
 for(const [k,v] of Object.entries({dcity:"bom",acity:"jfk",ddate:"2026-12-18",quantity:"2",Allianceid:"11527727",SID:"337245420"}))assert.equal(url.searchParams.get(k),v);
 assert.equal(tripFlightSearchHref("BOM","BOM","2026-12-18","2",new Date("2026-12-01")),null);
 const gateway=readFileSync(new URL("../src/app/go/marketplace/route.ts",import.meta.url),"utf8");assert.doesNotMatch(gateway,/tripFlightSearchHref/);assert.match(gateway,/departDate:start,people,\.\.\.preferences/);
});
test("legacy app destinations use stored rather than inferred country in web links",()=>{
 const s=readFileSync(new URL("../src/lib/mobile/destination-catalog.ts",import.meta.url),"utf8");
 assert.match(s,/fullSite:storedDestinationHref\(id,row.country\)/);
});

test("shared legacy URL fallback applies across every slug, not Cape Town only",()=>{
 const s=readFileSync(new URL("../src/lib/destinations/country-identity.ts",import.meta.url),"utf8");
 assert.match(s,/validatedCountry\(storedCountry\)\|\|null/);assert.doesNotMatch(s,/cape-town|South Africa/);
});
test("new dropdown and tab styles do not bypass central theme or embed server credentials",()=>{
 for(const path of ["src/components/mobile/MarketplacePlaceField.tsx","src/components/mobile/MarketplaceSearch.tsx","src/lib/ui/booking-tab-style.ts","src/components/sections/EcosystemFooter.tsx"]){
 const s=readFileSync(new URL("../"+path,import.meta.url),"utf8");assert.doesNotMatch(s,/style=\{|(?:bg|text|border)-\[#[0-9a-f]+\]|TRAVELPAYOUTS_API_TOKEN|SERVICE_ROLE_KEY|NUITEE_PRODUCTION_API_KEY/i);
 }
});

test("web directory and exact search preserve stored identity separately from display geography",async()=>{
 const {loadTenderTs:load}=await import("./helpers/tender-upgrade-loader.mjs");
 const country=load("src/lib/destinations/country.ts");const detail=load("src/lib/destinations/detail-link.ts",{"./country":country});
 for(const [slug,name] of [["cape-town","South Africa"],["mumbai","India"],["tokyo","Japan"],["london","United Kingdom"]]){
  for(const storedCountry of [null,"","   "])assert.equal(detail.destinationDetailHref({slug,country:name,storedCountry}),"/destinations/"+slug);
  assert.equal(detail.destinationDetailHref({slug,country:name,storedCountry:name}),"/destinations/"+slug+"?country="+encodeURIComponent(name));
  assert.equal(detail.destinationDetailHref({slug,country:name}),"/destinations/"+slug+"?country="+encodeURIComponent(name));
 }
 const dir=readFileSync(new URL("../src/app/destinations/page.tsx",import.meta.url),"utf8"),search=readFileSync(new URL("../src/app/destinations/search/page.tsx",import.meta.url),"utf8");
 assert.match(dir,/storedCountry:typeof item.country==="string"\?item.country:null/);assert.match(search,/storedCountry:typeof place.country==="string"\?place.country:null/);assert.match(search,/storedCountry:item.storedCountry/);
});

test("round-trip comparison candidate preserves return date and rejects invalid date combinations",()=>{
 const now=new Date("2026-12-01T00:00:00Z");
 const url=new URL(tripFlightSearchHref("CCU","RTM","2026-12-16","2",now,"2026-12-20"));
 assert.equal(url.searchParams.get("dcity"),"ccu");
 assert.equal(url.searchParams.get("acity"),"rtm");
 assert.equal(url.searchParams.get("triptype"),"rt");
 assert.equal(url.searchParams.get("rdate"),"2026-12-20");
 assert.equal(url.searchParams.get("quantity"),"2");
 for(const invalid of ["2026-12-16","2026-12-15","2027-02-30","2028-01-01"])assert.equal(tripFlightSearchHref("CCU","RTM","2026-12-16","2",now,invalid),null);
});
