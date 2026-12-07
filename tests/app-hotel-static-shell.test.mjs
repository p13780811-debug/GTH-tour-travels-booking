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
test("both app routes reuse the shared client workspace while retaining the immutable booking shell",()=>{
 const page=read("src/app/app/hotels/page.tsx"),dir=read("src/app/app/hotels/directory/page.tsx");
 assert.doesNotMatch(page,/force-dynamic|MobileAppSection|searchParams\s*:/);
 assert.match(page,/force-static/);
 assert.match(page,/<HotelWorkspace surface="app"\/>/);
 const workspace=read("src/app/hotels/HotelWorkspace.tsx");
 assert.match(workspace,/<Suspense/);
 assert.match(workspace,/hotelMode !== "directory"/);
 assert.match(workspace,/HotelBookingExperience[^>]*directHandoff/);
 assert.match(dir,/force-dynamic/);
 assert.match(dir,/<HotelWorkspace surface="app" directory\/>/);
 assert.match(read("scripts/cloudflare-prepare-static-shells.mjs"),/Missing immutable app hotel booking shell/);
 assert.match(read("scripts/cloudflare-public-html-cache.mjs"),/if\(!STATIC.has\(path\)/);
 assert.doesNotMatch(read("scripts/cloudflare-public-html-cache.mjs"),/"\/app\/hotels"/);
});
