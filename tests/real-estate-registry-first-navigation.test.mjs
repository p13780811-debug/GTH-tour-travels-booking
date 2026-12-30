import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const markets=fs.readFileSync("src/components/real-estate/GlobalMarkets.tsx","utf8");
const explorer=fs.readFileSync("src/app/real-estate/page.tsx","utf8");
const header=fs.readFileSync("src/components/real-estate/EstateHeader.tsx","utf8");
const presentation=fs.readFileSync("src/app/real-estate/registry/explorer-presentation.ts","utf8");

test("research-market city links open documented registry, never empty sale/rent results",()=>{
  assert.ok(markets.includes('href={`/real-estate/registry?q=${encodeURIComponent(city)}`}'));
  assert.ok(!markets.includes('href={`/real-estate?city='));
  assert.ok(!markets.includes('supabase.'));
  assert.ok(markets.includes('not counts or currently available property offers'));
  assert.ok(markets.includes('Not live sale/rent inventory'));
});
test("empty marketplace advertises separate registry research and consent-based onboarding",()=>{
  assert.match(explorer,/Verified property offers are coming to this marketplace/);
  assert.match(explorer,/href=\{"\/real-estate\/registry"/);
  assert.match(explorer,/href="\/real-estate\/post-property"/);
  assert.match(presentation,/active_inventory_count\)>0/);
  assert.match(presentation,/hasApprovedPropertyPhoto\(p\)/);
});
test("phone header keeps theme and menu while hiding redundant large links",()=>{
  assert.match(header,/className="hidden lg:block"><Link href="\/real-estate\/post-property"/);
  assert.match(header,/className="hidden lg:block"><Link href="\/real-estate\/profile"/);
  assert.match(header,/<ThemeToggle\/>/);
  assert.match(header,/aria-label=\{open \? "Close navigation" : "Open navigation"\}/);
});

test("registry stays separate from claims and sales",()=>{
 const pages=["page","RegistryTable","[slug]/page","compare/page"].map(name=>fs.readFileSync("src/app/real-estate/registry/"+name+".tsx","utf8"));
 for(const page of pages)assert.doesNotMatch(page,/claim-project|post-property|broker-catalog|property-claims|broker_lead_pack|micro_market_spotlight|Request Brochure|Book Site Visit|affiliate|property-media/i);
 assert.ok(pages[1].includes('"/real-estate/registry/"+encodeURIComponent(p.slug)'));
 assert.ok(pages[2].includes("maharera.maharashtra.gov.in"));
 assert.ok(explorer.includes("ExplorerHero")&&explorer.includes("MarketBar"));
 assert.doesNotMatch(explorer,/RegistryDiscovery|registry-preview/);
});
