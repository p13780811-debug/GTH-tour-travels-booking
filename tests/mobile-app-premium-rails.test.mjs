import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const f=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("Mobile home is source-backed and hero is compact, without 3 giant vertical pillars",()=>{
 const page=f("src/app/app/page.tsx")+f("src/components/mobile/MobileAppDashboard.tsx");
 assert.doesNotMatch(f("src/app/app/page.tsx"),/loadMobileDiscovery\(\)/);
 assert.match(page,/<MarketplaceServices\/>/);
 assert.doesNotMatch(f("src/app/app/page.tsx"),/<EcosystemHub appHome\/>/);
 assert.match(page,/<MobileAppDashboard mode="tools" compactHome\/>/);
 assert.match(page,/<MobileSupplierShowcase area=\{area\}/);
 assert.match(page,/MobileDiscoveryRail kind="destination"/);
 assert.match(page,/MobileDiscoveryRail kind="hotel"/);
 assert.match(page,/MobileDiscoveryRail kind="property"/);
 assert.match(page,/MobileDiscoveryRail kind="tender"/);
 assert.match(page,/MobileAppHeader/);
 assert.match(readFileSync(new URL("../src/components/mobile/MobileAppHeader.tsx",import.meta.url),"utf8"),/AppMonogram/);
 assert.match(page,/One world\. Your next move\./);
 assert.match(page,/action="\/app\/search"/);
 assert.match(page,/href="\/app\/board"/);
 assert.doesNotMatch(page,/One app\. Three worlds\./);
 assert.doesNotMatch(page,/h-44 overflow-hidden sm:h-52/);
});
test("All app card categories use same compact size and functional horizontal navigation",()=>{
 const rail=f("src/components/mobile/MobileDiscoveryRail.tsx")+f("src/app/globals.css");
 assert.match(rail,/w-\[44vw\]/);
 assert.match(rail,/aspect-\[16\/10\]/);
 assert.match(rail,/snap-x snap-mandatory/);
 assert.match(rail,/overflow-x-auto/);
 assert.match(rail,/touch/);
 assert.match(rail,/View all/);
 assert.match(rail,/scrollBy/);
 assert.match(rail,/aria-label/);
 assert.match(rail,/No licensed photo/);
});
test("Mobile PWA icons contain valid actual branded PNG assets",()=>{
 const manifest=f("src/app/manifest.ts");
 assert.match(manifest,/start_url: "\/app"/);
 for(const size of [192,512]){
  assert.ok(manifest.includes(`/app-brand/icon-${size}.png`));
  const png=readFileSync(new URL(`../public/app-brand/icon-${size}.png`,import.meta.url));
  assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16),size);
  assert.equal(png.readUInt32BE(20),size);
 }
 assert.match(manifest,/icon-maskable-512\.png/);
});
test("No fake hotels, real estate images or tender images get filled with stock photography",()=>{
 const source=f("src/lib/mobile/discovery.ts");
 assert.match(source,/\.from\("hotel_catalog"\)/);
 assert.match(source,/\.from\("properties"\)/);
 assert.match(source,/\.from\("tenders"\)/);
 assert.match(source,/\.eq\("source_verified",true\)/);
 assert.match(source,/\.eq\("is_public",true\)/);
 assert.match(source,/sourceId\.replace\("\/","-"\)/);
 assert.match(source,/image:null/);
 assert.doesNotMatch(source,/service_role|SUPABASE_SERVICE_ROLE_KEY|faker|Math\.random/);
});
test("Destination list uses the same equal-size horizontal cards on mobile and desktop",()=>{
 const page=f("src/app/destinations/page.tsx");
 const card=f("src/components/destination/DestinationCard.tsx");
 assert.match(page,/snap-x snap-mandatory/);
 assert.match(page,/overflow-x-auto/);
 assert.match(page,/<DestinationCard/);
 for(const path of ["src/components/destination/DestinationCard.tsx","src/components/destination/DestinationEcosystem.tsx","src/components/destination/DestinationSupplierPicks.tsx"]){
  const source=f(path);assert.match(source,/h-72 w-60 shrink-0 snap-start/);assert.match(source,/aspect-\[16\/9\]/);
 }
 assert.doesNotMatch(page,/md:grid md:grid-cols-2/);
 assert.doesNotMatch(page,/md:overflow-visible/);
});
test("App navigation still provides direct real product flows and safe-area bottom inset",()=>{
 const nav=f("src/components/MobileNav.tsx")+f("src/app/globals.css");
 for(const link of ["/app","/flights","/hotels","/real-estate","/tender"])assert.ok(nav.includes('href: "'+link+'"'));
 assert.match(nav,/env\(safe-area-inset-bottom/);
 const home=f("src/app/app/page.tsx");
 assert.match(home,/env\(safe-area-inset-bottom\)/);
 assert.match(home,/<AppDestinationRail area=\{area\}\/>/);
});
