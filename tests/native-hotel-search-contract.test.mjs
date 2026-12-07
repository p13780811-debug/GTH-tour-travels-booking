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
 assert.match(read("src/app/hotels/page.tsx"),/directHandoff nativeSearch/);
 assert.match(read("src/app/app/hotels/page.tsx"),/<HotelWorkspace\/>/);
 const wrapper=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(wrapper,/nativeSearch \? <NativeHotelSearch/);
 assert.match(wrapper,/!nativeSearch && showSearch/);
 assert.match(read("src/components/travel/ConnectedTravelWorkspace.tsx"),/<HotelBookingExperience currency=\{draft.currency\} directHandoff \/>/);
});
