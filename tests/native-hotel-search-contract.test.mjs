import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("hotel workspaces use the documented original SearchBar default behavior",()=>{
 const source=read("src/components/hotel/NativeHotelSearch.tsx");
 assert.match(source,/sdk\.init\(\{domain:new URL\(HOTEL_BOOKING_ORIGIN\)\.hostname,deepLinkParams\}\)/);
 assert.match(source,/sdk\.SearchBar\.create\(/);
 assert.doesNotMatch(source,/onSearchClick\s*:|<iframe|window\.location\.|fetch\(|hotelWidgetSearchParams/);
 assert.match(source,/gth-nuitee-hotels-list-sdk/);
 assert.match(read("src/app/hotels/page.tsx"),/searchPath=\{workspacePath\} directHandoff \/>/);
 assert.match(read("src/app/app/hotels/page.tsx"),/<HotelWorkspace\/>/);
 const wrapper=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(wrapper,/nativeSearch = true/);
 assert.match(wrapper,/nativeSearch \? <NativeHotelSearch/);
 assert.doesNotMatch(source,/connectNuiteeWidgetTheme|styles\.supplier|MutationObserver|ResizeObserver|gth-hotel-search-widget/);
 assert.match(source,/className="min-w-0 w-full"/);
 assert.match(wrapper,/!nativeSearch && showSearch/);
 assert.match(read("src/components/travel/ConnectedTravelWorkspace.tsx"),/<HotelBookingExperience currency=\{draft.currency\} directHandoff nativeSearch=\{false\} \/>/);
});

test("native retry replaces only an unavailable exact official script after pending load settles",()=>{
 const source=read("src/components/hotel/NativeHotelSearch.tsx");
 assert.match(source,/function loadNativeSdk\(retry=false\)/);
 const valid=source.indexOf("if(loaded?.SearchBar?.create)");
 const pending=source.indexOf("if(pending)return pending;");
 const trusted=source.indexOf("if(script&&script.src!==HOTEL_WIDGET_SCRIPT)");
 const replace=source.indexOf("if(retry&&script){script.remove();script=null;}");
 assert.ok(valid>=0&&pending>valid&&trusted>pending&&replace>trusted);
 assert.match(source,/loadNativeSdk\(attempt>0\)/);
 assert.match(source,/\[mountId,displayCurrency,attempt\]/);
 const qa=read("scripts/qa-hotel-landing.mjs");
 assert.match(qa,/NATIVE_STALE_SDK_RETRY_AND_HANDOFF_FIXTURE_PASS/);
 assert.match(qa,/await retryRequest/);
 assert.match(qa,/await retryNavigation/);
});
