import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("city/hotel URLs default to Nuitee booking, local directory only explicitly selected",()=>{
 const hotel=read("src/app/hotels/page.tsx");
 const app=read("src/app/app/hotels/page.tsx")+read("src/components/mobile/AppHotelBooking.tsx");
 // The landing itself now selects booking for city/name inputs; Next config
 // continues to support old links. Only explicit directory mode opens OSM.
 const config=read("next.config.ts");
 assert.match(config,/bookingKeys=\["city","destination","name","country"\]/);
 assert.match(config,/missing:\[\{type:"query" as const,key:"view"\}\]/);
 assert.match(config,/destination:"\/hotels\?view=booking"/);
 assert.match(hotel,/params\.get\("view"\) === "directory" \|\| params\.get\("directory"\) === "1"/);
 assert.doesNotMatch(hotel,/params\.get\("view"\) !== "booking"/);
 assert.match(hotel,/hotelMode === "booking" &&/);
 assert.match(hotel,/<HotelBookingExperience key=\{currency\}/);
 assert.match(hotel,/HotelBookingExperience key=\{currency\}/);
 assert.match(read("src/middleware.ts"),/isAppHotelDirectory\(pathname,_request.nextUrl.searchParams\)/);
 assert.match(read("src/lib/travel/app-hotel-directory.ts"),/directory\[0\]==="1".*view\[0\]==="directory"/);
 assert.doesNotMatch(app,/MobileAppSection|force-dynamic/);
 assert.doesNotMatch(app,/\["q","category","country","destination","page"\]/);
 assert.match(hotel,/HotelBookingExperience key=\{currency\} currency=\{currency\} searchPath=\{workspacePath\} directHandoff/);
 const booking=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(booking,/Choose the destination in the genuine worldwide hotel search below/);
 assert.match(app,/<HotelWorkspace\/>/);
 assert.match(app,/HotelBookingExperience searchPath="\/app\/hotels" currency=\{currency\} compact=\{compact\}/);
 assert.match(hotel,/workspacePath\+"\?"/);
});
test("global and mobile search never confuse public OSM listings with live Nuitee room rates",()=>{
 const glob=read("src/app/search/page.tsx");
 const mobile=read("src/lib/mobile/universal-search.ts");
 assert.match(glob,/if \(category === "hotel"\)/);
 assert.match(glob,/new URLSearchParams\(\{view:"booking"/);
 assert.match(glob,/view:"booking", name: item\.name/);
 assert.doesNotMatch(glob,/view:"directory", name: item\.name/);
 assert.match(mobile,/category==="hotel"\)return \{category,href:hotelTarget\(query\)\}/);
 assert.match(mobile,/view:"booking",city:city\.name/);
 assert.match(mobile,/view:"booking",city:place/);
 assert.doesNotMatch(mobile,/directory:"1"/);
 assert.doesNotMatch(mobile,/\/hotels\/results\?/);
});
test("Nuitee hosted picker owns destination selection and supplier results handoff",()=>{
 const builder=read("src/lib/travel/hotel-whitelabel.ts");
 const ui=read("src/components/hotel/HotelBookingExperience.tsx");
 const provider=read("src/lib/travel/hotel-provider-search.ts");
 const native=read("src/components/hotel/NativeHotelSearch.tsx");
 assert.match(builder,/HOTEL_BOOKING_ORIGIN = "https:\/\/hotel\.gthproglobal\.com"/);
 assert.match(builder,/place\.place_id/);
 assert.match(builder,/parseHotelBookingSearch\(params\)/);
 assert.match(ui,/<NativeHotelSearch/);
 assert.match(ui,/hotelWhiteLabelUrl\(selectedStay\)/);
 assert.match(native,/hotelWhiteLabelSearchUrl\(currency\)/);
 assert.match(native,/candidate\.origin===HOTEL_BOOKING_ORIGIN/);
 assert.doesNotMatch(native,/sdk\.SearchBar\.create|mountNuiteePlacesTransport|onSearchClick|srcDoc/);
 assert.match(ui,/bookingQuery \? parseHotelBookingSearch\(new URLSearchParams\(bookingQuery\)\) : null/);
 assert.match(provider,/contextualHotelHref/);
 for(const src of [globSafe(read("src/app/app/hotels/page.tsx")),read("src/lib/mobile/universal-search.ts")]){
  assert.doesNotMatch(src,/NUITEE_API_KEY|SUPABASE_SERVICE_ROLE_KEY|fetch\(["']https:\/\/api\.liteapi/);
 }
});
function globSafe(text){return text;}
test("travel city booking links preserve city without inventing supplier place IDs",()=>{
 for(const file of [
  "src/components/travel/MappedCityDiscovery.tsx",
  "src/components/travel/GuideDiscoveryRails.tsx",
  "src/components/travel/GuidePartnerHandoffs.tsx",
  "src/components/travel/GuideDetail.tsx",
  "src/components/destination/DestinationExplorerResults.tsx",
  "src/data/blogExpansion.ts",
 ]){
  const c=read(file);
  assert.ok(c.includes("/hotels?view=booking&city="),file);
  assert.ok(!c.includes("/hotels/results?city="),file);
 }
});

// A single current-base boundary policy must continue to reject protected paths.
test("permanent travel boundary covers sensitive paths without historical PR exemptions",async()=>{
 const {isProtectedPath}=await import("../scripts/check-connected-travel-boundaries.mjs");
 for(const path of ["src/app/globals.css","src/app/layout.tsx","src/middleware.ts",
  "src/app/hotels/direct/example/page.tsx","src/app/api/hotels/partner/direct-checkout/route.ts",
  ".github/workflows/release.yml",".env.local","src/.env.production","supabase/migrations/example.sql",
  "src/lib/security/rate-limit.ts","src/lib/router/deepLinkFactory.ts","wrangler.jsonc"])
  assert.equal(isProtectedPath(path),true,path);
 for(const path of ["src/components/hotel/NativeHotelSearch.tsx","src/app/api/hotels/places-search/route.ts",
  "tests/hotel-booking-intent-regression.test.mjs"])
  assert.equal(isProtectedPath(path),false,path);
});
