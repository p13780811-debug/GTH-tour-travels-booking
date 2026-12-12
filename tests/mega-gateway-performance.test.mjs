import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync,existsSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const page=read("src/app/mega-aggregator/page.tsx");
const hero=read("src/app/mega-aggregator/EcosystemHeroCarousel.tsx");
test("gateway has one hero, no request-time DB, and preserves app mode",()=>{
 assert.equal((page.match(/<EcosystemHeroCarousel gateway \/>/g)||[]).length,1);
 assert.doesNotMatch(page,/createClient|\.from\(|<HeroSlider/);
 assert.match(page,/export const dynamic = "force-static"/);
 assert.match(read("src/app/app/page.tsx"),/<AppHomeHero\/>/);
 assert.match(page,/href="\/destinations"/);
 assert.match(page,/href="\/maldives-elite-escape"/);
 assert.match(hero,/href="\/ai-trip"/);
 assert.match(hero,/href="\/contact"/);
});
test("gateway photos are local bounded assets and hero links target existing modules",()=>{
 const chunk=hero.split("const gatewaySlides = [")[1].split("] as const;")[0];
 const slides=[...chunk.matchAll(/href:"([^"]+)",image:"([^"]+)"/g)];
 assert.equal(slides.length,10);
 for(const [,route,asset] of slides){
  assert.ok(existsSync(new URL("../src/app"+route+"/page.tsx",import.meta.url)),route);
  assert.match(asset,/^\/images\/.*\.webp$/);
  assert.ok(statSync(new URL("../public"+asset,import.meta.url)).size<=150000,asset);
 }
 for(const [,asset] of page.matchAll(/image_url: "([^"]+)"/g))
  assert.ok(statSync(new URL("../public"+asset,import.meta.url)).size<=100000,asset);
 assert.match(hero,/gateway\?index===active:/);
 assert.match(hero,/priority=\{index===0\}/);
});
test("four remaining external programmes retain tracking; retired insurance is first-party only",()=>{
 for(const tracking of ["partner_id=DF3NBKA","klook.tpo.lv/IKb6eSUe","tpo.lv/GFuzmgYk","airhelp.tpo.lv/W9baN8JY"])
  assert.ok(page.includes(tracking),tracking);
 assert.match(page,/link: "\/insurance"/);
 assert.match(page,/GTHNetwork partners=\{partners\} discoveryOnly gateway/);
 const gatewayCss=read("src/app/mega-aggregator/Gateway.module.css");
 assert.doesNotMatch(gatewayCss, /:global\(\.gth-btn(?:-gold)?\)|#[0-9a-f]{3,8}\b|--btn-(?:bg|text)\s*:/i);
 assert.match(page,/gth-btn-gold/);
});
