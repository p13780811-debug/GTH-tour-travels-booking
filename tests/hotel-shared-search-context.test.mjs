import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("shared hotel workspace owns currency, without a second booking currency snapshot",()=>{
 const page=read("src/app/hotels/page.tsx"),booking=read("src/components/hotel/HotelBookingExperience.tsx"),comparison=read("src/components/hotel/HotelOptionSelector.tsx");
 assert.match(page,/currency=hotelCurrency\(params.get\("currency"\)\)/);
 assert.match(booking,/displayCurrency=hotelCurrency\(currency\)/);
 assert.match(booking,/hotelBookingParams\(\{\.\.\.restored,currency:displayCurrency\}\)/);
 assert.match(booking,/<WorldwideStayWidget key=\{displayCurrency\} initialCurrency=\{displayCurrency\} onCurrencyChange=\{replaceHotelSearchCurrency\}/);
 assert.match(booking,/fallback=\{<NativeHotelSearch key=\{displayCurrency\} currency=\{displayCurrency\}/);
 assert.match(comparison,/<WorldwideStayWidget initialMode="worldwide" initialCurrency=\{hotelCurrency\(defaultCurrency\)\} onCurrencyChange=\{replaceHotelSearchCurrency\}/);
 assert.match(comparison,/const current=useHotelSearchParams\(\)/);
 assert.match(comparison,/defaultCurrency=currency\|\|initial\("currency"\)/);
 assert.match(comparison,/stayKey\.delete\("currency"\)/);
 assert.match(comparison,/<HotelCurrencySelector value=\{hotelCurrency\(defaultCurrency\)\} onChange=\{replaceHotelSearchCurrency\}/);
 assert.doesNotMatch(page,/HotelBookingExperience key=\{currency\}/);
 assert.equal((comparison.match(/<button type="submit"/g)||[]).length,2);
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

test("hotel booking and directory tabs use one URL-owned mode, with a synchronous same-page query notification",()=>{
 const page=read("src/app/hotels/page.tsx");
 assert.match(page,/const hotelMode:"booking"\|"directory"=directoryRequested\?"directory":"booking"/);
 assert.doesNotMatch(page,/setHotelMode/);
 assert.match(page,/const url=new URL\(window.location.href\)/);
 assert.match(page,/url.searchParams.delete\("directory"\)/);
 assert.match(page,/url.searchParams.set\("view",mode\)/);
 assert.match(page,/window.history.replaceState\(null,"",url\);\s*window.dispatchEvent\(new Event\(HOTEL_SEARCH_QUERY_EVENT\)\)/);
});
