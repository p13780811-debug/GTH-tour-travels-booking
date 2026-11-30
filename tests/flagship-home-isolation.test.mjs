import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("flagship homepage retains cinematic hero and four pillars without app marketplace sections",()=>{
 const home=readFileSync("src/components/home/FlagshipHome.tsx","utf8");
 assert.doesNotMatch(home, /MarketplaceSearch|MarketplaceDeals|MarketplaceServices|MarketplaceDock|PartnerDeals|TripAffiliateWidgets/);
 assert.match(home, /id="pillars"/);
 assert.match(home, /GTH PRO app and Research Desk shortcuts/);
 assert.match(home, /<HomeCapabilityProof \/>/);
 const app=readFileSync("src/app/app/page.tsx","utf8");
 assert.match(app, /<MarketplaceSearch surface="app"\/>/);
 assert.match(app, /<MarketplaceDeals\/>/);
 assert.match(app, /<MarketplaceServices appHome\/>/);
});
