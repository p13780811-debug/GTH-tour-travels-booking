import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read = p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("unified transport hub mounts exactly the selected existing booking surface",()=>{
 const page=read("src/app/transport/page.tsx");
 for(const mode of ["flight","train","bus","ferry","transfer","cars","cruise","pass"])assert.ok(page.includes('mode:"'+mode+'"'),mode);
 assert.match(page,/mode==="flight"\?<FlightPartnerComparison[^]+:<KiwiFlightResults/);
 assert.match(page,/mode==="transfer"&&<><TransferProviderWidgets\/><AirportJourneyServices\/>/);
 assert.match(page,/mode==="cars"&&<><TravelpayoutsCarWidget\/>/);
 assert.match(page,/<FlagshipTransportConsole[^>]+fixedMode/);
 assert.match(page,/action="\/cruises#cruise-options"/);
 assert.doesNotMatch(page,/tpwidg\.com|Math\.random|dangerouslySetInnerHTML/);
 assert.match(read("src/app/travel/page.tsx"),/href="\/transport"[^]+Open transport marketplace/);
});
test("shared context uses existing validation and explicit airport identity",()=>{
 const context=read("src/lib/travel/transport-marketplace-context.ts");
 assert.match(context,/cleanLinkPlace\(raw\.from,80\)/);
 assert.match(context,/cleanLinkCurrency\(raw\.currency\)/);
 assert.match(context,/Number\.isFinite\(linkDate\(value\)\)/);
 assert.match(context,/new URLSearchParams\(\{mode\}\)/);
 assert.match(context,/returnDate=date&&end>date\?end:""/);
 const page=read("src/app/transport/page.tsx");
 assert.match(page,/resolveWorldwideAirport\(journey\.from\)/);
 assert.match(page,/transportMarketplaceHref\(category,journey\)/);
 assert.match(page,/transportReturnHref=\{transportMarketplaceHref\("flight",journey\)\}/);
 assert.match(page,/no undocumented prefill is applied/);
 assert.match(read("src/components/travel/FlagshipTransportConsole.tsx"),/!fixedMode&&!railOnly&&<div role="group" aria-label="Transport mode"/);
});
