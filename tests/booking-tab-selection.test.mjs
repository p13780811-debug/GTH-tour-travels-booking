import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bookingTabStyle} from "../src/lib/ui/booking-tab-style.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("selected tab inherits central primary button, inactive tabs use neutral surfaces",()=>{
 const active=bookingTabStyle(true),inactive=bookingTabStyle(false);
 assert.match(active,/\bgth-btn-gold\b/);
 assert.match(inactive,/bg-\[var\(--bg-soft\)\] text-\[var\(--text-soft\)\]/);
 assert.doesNotMatch(inactive,/gth-btn/);
 assert.doesNotMatch(active+inactive,/#[0-9a-f]{3,8}\b|--btn-bg|bg-\[var\(--text\)\]/);
 for(const p of ["src/components/mobile/MarketplaceSearch.tsx","src/components/destination/DestinationTravelSearch.tsx","src/components/travel/GTHTransportSearchWidget.tsx"]){
  const source=read(p);assert.match(source,/aria-pressed=/);assert.match(source,/className=\{bookingTabStyle\(/);
 }
});
test("visible mode captions and editable selected destination retain actual city and country",()=>{
 const marketplace=read("src/components/mobile/MarketplaceSearch.tsx"),field=read("src/components/mobile/MarketplacePlaceField.tsx"),dest=read("src/components/destination/DestinationTravelSearch.tsx");
 assert.match(marketplace,/aria-describedby="marketplace-mode-caption"/);
 assert.match(field,/initialPlace\?:MarketplacePlace/);
 assert.match(field,/aria-describedby=\{id\+"-hint"\}/);
 assert.match(dest,/initialPlace=\{\{name:city,countryCode\}\}/);
 assert.match(dest,/chosenCity=form.get\("city"\),chosenCountry=form.get\("country"\)/);
 assert.doesNotMatch(dest,/readOnly value=/);
});
