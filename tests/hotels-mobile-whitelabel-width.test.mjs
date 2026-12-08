import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const css=readFileSync("src/app/globals.css","utf8");
const search=readFileSync("src/components/hotel/HotelBookingExperience.tsx","utf8");
const supplier=readFileSync("src/lib/travel/hotel-whitelabel.ts","utf8");

test("mobile hotel search occupies available screen width using existing centralized hotel CSS",()=>{
 const marker="/* GTH HOTEL BOOKING SCOPED EXTENSION START */";
 const offset=css.indexOf(marker);
 assert.ok(offset>=0);
 const section=css.slice(offset);
 const mobile=section.slice(section.indexOf("@media (max-width: 640px)"));
 assert.match(mobile,/\.gth-hotel-booking \{ width: 100%; max-width: 100%;/);
 assert.match(mobile,/\.gth-hotel-search-panel \{ margin-inline: calc\(-1 \* var\(--space-md\)\); \}/);
 assert.match(mobile,/\.gth-hotel-search-frame \{ border-radius: 0; \}/);
 assert.match(mobile,/body\.gth-hotel-search-widget \{ padding: 0; \}/);
 assert.match(mobile,/\.gth-hotel-search-widget \.search-bar \{ width: 100%; max-width: 100%; \}/);
 assert.match(section,/\.gth-hotel-booking \{[^}]*background: var\(--card\); color: var\(--text\);/);
 assert.match(section,/\.gth-hotel-search-widget \.search-bar \{[^}]*background: var\(--card\); color: var\(--text\);/);
 assert.doesNotMatch(mobile,/#fff|#ffffff|background:\s*white|color:\s*white/);
});

test("hosted supplier search has no legacy iframe or GTH DOM mutation",()=>{
 const native=readFileSync("src/components/hotel/NativeHotelSearch.tsx","utf8");
 assert.match(search,/<NativeHotelSearch/);
 assert.doesNotMatch(search,/srcDoc|searchDocument|loadSearch/);
 assert.match(native,/hotelWhiteLabelSearchUrl\(currency\)/);
 assert.doesNotMatch(native,/sdk\.SearchBar\.create|mountNuiteePlacesTransport|<iframe/);
 assert.doesNotMatch(native,/MutationObserver|styles\.supplier|connectNuiteeWidgetTheme/);
 assert.match(supplier,/https:\/\/hotel\.gthproglobal\.com/);
});
