import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("native search owns selection and default booking; no legacy search iframe or DOM styling",()=>{
 const source=read("src/components/hotel/NativeHotelSearch.tsx"),wrapper=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(source,/sdk\.SearchBar\.create\(/);assert.match(source,/initializeNuiteeSdk\(sdk\)/);assert.match(source,/mountNuiteePlacesTransport\(\)/);assert.match(source,/restoreTransport\(\)/);
 assert.doesNotMatch(source,/onSearchClick\s*:|connectNuiteeWidgetTheme|styles\.supplier|MutationObserver|ResizeObserver/);
 assert.match(wrapper,/<NativeHotelSearch/);assert.doesNotMatch(wrapper,/srcDoc|searchDocument|searchFrame|loadSearch|nativeSearch/);
 assert.match(read("src/app/hotels/page.tsx"),/searchPath=\{workspacePath\} directHandoff/);
 assert.match(read("src/app/app/hotels/page.tsx"),/<HotelWorkspace\/>/);
 assert.match(read("src/components/travel/ConnectedTravelWorkspace.tsx"),/<HotelBookingExperience currency=\{draft.currency\} directHandoff \/>/);
 const loader=read("src/components/hotel/nuitee-sdk.ts");
 assert.match(loader,/initialized.has\(sdk\)/);assert.match(loader,/initialized.add\(sdk\)/);
 assert.match(loader,/if\(retry&&script\)/);assert.match(loader,/if\(pending\)/);
 assert.match(read("scripts/qa-hotel-landing.mjs"),/NATIVE_STALE_SDK_RETRY_AND_HANDOFF_FIXTURE_PASS/);
});
