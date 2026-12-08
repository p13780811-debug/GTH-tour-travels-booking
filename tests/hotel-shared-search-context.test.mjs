import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("shared hotel workspace owns currency, without a second booking currency snapshot",()=>{
 const page=read("src/app/hotels/page.tsx"),booking=read("src/components/hotel/HotelBookingExperience.tsx"),comparison=read("src/components/hotel/HotelOptionSelector.tsx");
 assert.match(page,/currency=hotelCurrency\(params.get\("currency"\)\)/);
 assert.match(booking,/displayCurrency=hotelCurrency\(currency\)/);
 assert.match(booking,/hotelBookingParams\(\{\.\.\.restored,currency:displayCurrency\}\)/);
 assert.match(booking,/<NativeHotelSearch key=\{displayCurrency\} currency=\{displayCurrency\}/);
 assert.match(comparison,/const current=useHotelSearchParams\(\)/);
 assert.match(comparison,/defaultCurrency=currency\|\|initial\("currency"\)/);
});
test("direct hotel search keeps server validation, fixed origin and honest unmapped fallback",()=>{
 const source=read("src/components/hotel/HotelOptionSelector.tsx");
 assert.match(source,/value="direct"/);
 assert.match(source,/fetch\("\/api\/hotels\/options\?"/);
 assert.match(source,/url.origin!==HOTEL_BOOKING_ORIGIN/);
 assert.match(source,/primary.capability==="city-search"\)\{window.location.assign\(url.href\)/);
 assert.match(source,/setDirectFallback\(true\)/);
 assert.match(source,/params.delete\("adults"\);params.delete\("rooms"\)/);
 assert.match(source,/window.setTimeout\(\(\)=>controller.abort\(\),8000\)/);
 assert.doesNotMatch(source,/XMLHttpRequest|sdk\.SearchBar|MutationObserver/);
});

test("force-static app hotel hydration starts with one deterministic query snapshot",()=>{
 const hook=read("src/components/hotel/useHotelSearchParams.ts");
 assert.match(hook,/const staticAppShell=pathname==="\/app\/hotels"/);
 assert.match(hook,/useSyncExternalStore\(subscribe,browserQuery,\(\)=>staticAppShell\?"":next.toString\(\)\)/);
 assert.match(hook,/return window.location.search.slice\(1\)/);
 const page=read("src/app/app/hotels/page.tsx");
 assert.match(page,/force-static/);
});
