import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {isAppHotelDirectory} from "../src/lib/travel/app-hotel-directory.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("only explicit directory queries are rewritten",()=>{
 for(const q of ["directory=1","view=directory","directory=1&city=Goa","view=directory&q=hotel"])assert.equal(isAppHotelDirectory("/app/hotels",new URLSearchParams(q)),true,q);
 for(const q of ["","city=Tokyo&country=JP","view=booking&placeId=abc","directory=1&directory=0","view=directory&view=booking","directory=0","q=hotel"])assert.equal(isAppHotelDirectory("/app/hotels",new URLSearchParams(q)),false,q);
 assert.equal(isAppHotelDirectory("/hotels",new URLSearchParams("directory=1")),false);
});
test("default booking route does not import the dynamic catalogue",()=>{
 const page=read("src/app/app/hotels/page.tsx"),dir=read("src/app/app/hotels/directory/page.tsx");
 assert.doesNotMatch(page,/force-dynamic|MobileAppSection|searchParams\s*:/);
 assert.match(page,/<Suspense fallback=/);
 assert.match(page,/<AppHotelBooking compact \/>/);
 const booking=read("src/components/mobile/AppHotelBooking.tsx");
 assert.match(booking,/ready\?<HotelBookingExperience searchPath="\/app\/hotels"/);
 assert.match(booking,/compact=\{compact\}/);
 assert.match(dir,/force-dynamic/);
 assert.match(dir,/MobileAppSection params=/);
 assert.match(read("scripts/cloudflare-prepare-static-shells.mjs"),/Missing immutable app hotel booking shell/);
 assert.match(read("scripts/cloudflare-public-html-cache.mjs"),/if\(!STATIC.has\(path\)/);
 assert.doesNotMatch(read("scripts/cloudflare-public-html-cache.mjs"),/"\/app\/hotels"/);
});
