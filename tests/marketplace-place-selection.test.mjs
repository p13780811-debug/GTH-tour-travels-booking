import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("marketplace uses selected locations rather than forwarding partial text",()=>{
 const form=read("src/components/mobile/MarketplaceSearch.tsx"),field=read("src/components/mobile/MarketplacePlaceField.tsx"),route=read("src/app/go/marketplace/route.ts");
 assert.match(form,/<MarketplacePlaceField/);assert.match(field,/role="combobox"/);
 assert.match(field,/setCustomValidity\(picked\?/);assert.match(field,/name="country"/);
 assert.match(route,/worldwideFlightHandoff\(from,to,start,people,marker/);
 assert.match(route,/marketplaceHotelHandoff\(city, start, end, people,country,preferences\)/);
 assert.match(form,/name="provider" value="auto"/);assert.doesNotMatch(form,/Booking partner/);
 assert.match(read("src/app/app/layout.tsx"),/<AppConnectedServices\/>/);
});
