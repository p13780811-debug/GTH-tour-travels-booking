import test from "node:test";import assert from "node:assert/strict";import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("image marketplace opens isolated booking workspaces without mounting supplier scripts",()=>{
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
