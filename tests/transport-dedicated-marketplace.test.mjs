import test from "node:test";import assert from "node:assert/strict";import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("image marketplace renders selected booking surfaces without duplicate generic search forms",()=>{
 const landing=read("src/components/travel/TransportMarketplaceLanding.tsx"),book=read("src/app/transport/book/[service]/page.tsx");
 assert.match(landing,/aria-label="Choose transport service"/);
 assert.match(landing,/target="_blank" rel="noopener noreferrer"/);
 assert.match(landing,/aria-pressed=\{selected===id\}/);
 assert.match(landing,/<ConnectedGroundSearch/);
 assert.doesNotMatch(landing,/href=\{transportBookingHref\(id,journey/);
 assert.match(landing,/data-transport-hero=\{active.id\}/);
 assert.match(landing,/scrollBy/);assert.match(landing,/overflow-x-auto/);
 assert.doesNotMatch(landing,/tpwidg\.com|dangerouslySetInnerHTML|Math\.random/);
 assert.match(book,/TRANSPORT_BOOKING_SERVICES.some/);
 assert.match(book,/whiteLabelFlightHref\(context,"web"\)/);
 for(const [_,file] of landing.matchAll(/transport\("([^"]+)"\)/g))assert.ok(existsSync(new URL("../public/images/transport/"+file+".webp",import.meta.url)),file);
 for(const [_,file] of landing.matchAll(/city\("([^"]+)"\)/g))assert.ok(existsSync(new URL("../public/images/cities/"+file+".jpg",import.meta.url)),file);
});

test("marketplace rails occupy full width and fit whole cards at each breakpoint",()=>{
 const landing=read("src/components/travel/TransportMarketplaceLanding.tsx");
 assert.match(landing,/grid w-full min-w-0 grid-cols-1 gap-5/);
 assert.doesNotMatch(landing,/grid min-w-0 gap-5 lg:grid-cols-2/);
 assert.match(landing,/w-full min-w-0 max-w-full snap-x snap-mandatory gap-3/);
 assert.match(landing,/basis-full snap-start/);
 assert.match(landing,/sm:basis-\[calc\(\(100%_-_0\.75rem\)\/2\)\]/);
 assert.match(landing,/lg:basis-\[calc\(\(100%_-_2\.25rem\)\/4\)\]/);
 assert.match(landing,/node\.clientWidth\+gap/);
 assert.doesNotMatch(landing,/w-\[min\(78vw,280px\)\]/);
});

test("transport-only modes render their existing search tools",()=>{
 const landing=read("src/components/travel/TransportMarketplaceLanding.tsx");
 assert.match(landing,/selected==="cars"\?<CarSearch/);
 assert.match(landing,/selected==="transfer"\?<TransferSearch/);
 assert.match(landing,/selected==="flight"\?<GTHTransportSearchWidget mode="flight" flightOnly/);
 assert.doesNotMatch(landing,/action=\{"\/transport\/book\/"\+selected\}/);
 assert.match(read("src/components/travel/FlagshipTransportPage.tsx"),/mode==="train"\|\|mode==="bus"\|\|mode==="ferry"/);
});
