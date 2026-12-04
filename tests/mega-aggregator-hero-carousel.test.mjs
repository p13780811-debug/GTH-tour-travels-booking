import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const page=read("src/app/mega-aggregator/page.tsx");
const hero=read("src/app/mega-aggregator/EcosystemHeroCarousel.tsx");
const search=read("src/app/mega-aggregator/EcosystemUnifiedSearch.tsx");
const media=read("src/lib/destinations/visual-media.ts");

test("keeps the approved heading and original photos through the shared module registry",()=>{
 assert.match(hero,/Your world\. One connected gateway\./);
 const images=["/images/mega/hotels.jpg","/images/mega/flights.jpg","/images/mega/tours.jpg","/images/real-estate.jpg","/images/tender.jpg"];
 for(const img of images){
  assert.match(hero,/const slides=MARKETPLACE_HERO_SLIDES/);
  assert.ok(media.includes(img),"Missing shared slide "+img);
  assert.ok(existsSync(new URL("../public"+img,import.meta.url)),"Missing uploaded photo "+img);
 }
});
test("autoplay plus swipe plus reduced motion, not a static single image",()=>{
 assert.match(hero,/window\.setInterval/);
 assert.match(hero,/window\.clearInterval/);
 assert.match(hero,/prefers-reduced-motion: reduce/);
 assert.match(hero,/onTouchStart/);
 assert.match(hero,/onTouchEnd/);
 assert.match(hero,/aria-pressed/);
 assert.match(hero,/transition-opacity/);
});
test("first-party search follows the responsive carousel",()=>{
 assert.match(page,/<EcosystemHeroCarousel gateway \/>/);
 assert.match(page,/mx-auto mt-5 w-full/);
 assert.match(hero,/aspect-\[2\/1\]/);
 assert.match(search,/action=\{appHome\?"\/app\/search":"\/search"\} method="get"/);
 assert.match(page,/<EcosystemUnifiedSearch \/>/);
 assert.match(read("src/app/app/page.tsx"),/<AppHomeHero\/>/);
 assert.match(read("src/components/mobile/AppHomeHero.tsx"),/<EcosystemUnifiedSearch appHome\/>/);
});
test("no custom backgrounds or duplicated intro/hero panels",()=>{
 assert.doesNotMatch(hero,/bg-black|bg-gradient|style=\{|gth-glass|from-black|via-black/);
 assert.doesNotMatch(page,/gth-master-intro|src="\/images\/mega\/tours.jpg"/);
 assert.match(page,/className="w-full transition-colors duration-300"/);
 assert.doesNotMatch(page,/className="gth-master-home/);
 assert.doesNotMatch(page, /<HeroSlider \/>/);
  assert.equal((page.match(/<EcosystemHeroCarousel gateway \/>/g)||[]).length,1);
});

test("gateway controls wait for hydration and preserve the exact Flights link",()=>{
 assert.match(hero,/useSyncExternalStore\(subscribeToHydration,clientReady,serverReady\)/);
 assert.equal((hero.match(/disabled=\{gateway&&!hydrated\}/g)||[]).length,2);
 assert.match(hero,/name:"Flights",href:"\/flights"/);
 assert.match(hero,/data-hero-module-link="true" href=\{items\[active\].href\}/);
 const qa=read("scripts/cloudflare-transport-qa.py");
 assert.match(qa,/expect\(flights\).to_have_attribute\("aria-pressed", "true"\)/);
 assert.match(qa,/expect\(link\).to_have_attribute\("href", "\/flights"\)/);
 assert.match(qa,/expect\(link\).to_be_visible\(\)/);
});
