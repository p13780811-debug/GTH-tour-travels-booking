import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
const read = path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("destination details keep genuine supplier rails and compact secondary links", ()=>{
 const page=read("src/app/destinations/[slug]/page.tsx");
 assert.match(page,/<DestinationSupplierPicks/);
 assert.match(page,/<CitySpineHub[^>]+compactLinks/);
 assert.match(page,/<DestinationEcosystem[^>]+compactLinks/);
 assert.match(page,/aria-label="Travel planning links"/);
 assert.doesNotMatch(page,/Travel guides horizontal cards|Illustrative visual/);
 const hub=read("src/components/destination/CitySpineHub.tsx");
 assert.match(hub,/compactLinks\?HubLinkRow:HubCard/);
 assert.match(hub,/item\.provider!=="nuitee"/);
});
test("detail uses reviewed location photographs and grouped credits",()=>{
 const page=read("src/app/destinations/[slug]/page.tsx");
 assert.match(page,/resolveLocationPhoto\(mediaSession,"detail:"\+slug/);
 assert.match(page,/resolveLocationPhoto\(mediaSession,"related:"\+place.slug/);
 assert.match(page,/resolvedVisual:photo\?\.url\?\?null/);
 assert.match(page,/<PhotoCredits photos=\{/);
 assert.doesNotMatch(page,/destinationServicePhoto\(|destinationVisual\(/);
});
