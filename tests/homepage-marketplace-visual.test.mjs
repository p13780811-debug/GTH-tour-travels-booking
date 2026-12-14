import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("customer marketplace precedes the cinematic brand and uses existing local photos",()=>{
 const home=read("src/components/home/FlagshipHome.tsx");
 assert.ok(home.indexOf("<HomepageSearchConsole countries=")<home.indexOf("<FlagshipDiscovery"));
 assert.ok(home.indexOf("<FlagshipDiscovery")<home.indexOf("<section className={styles.hero}"));
 assert.ok(existsSync("public/images/locations/paris--2.webp"));
 const sections=JSON.parse(read("src/components/home/homepage-visual-library.json"));
 for(const id of ["offers","stays","world","india","beach","mountains","transport","events","business"])assert.ok(sections.some(s=>s.id===id));
 const paths=sections.flatMap(s=>s.cards.map(c=>c.editorial).filter(Boolean));
 assert.equal(paths.length,new Set(paths).size);
 for(const p of paths)assert.ok(existsSync("public"+p),p);
});
test("homepage inventory uses cache only and does not render price fields",()=>{
 const route=read("src/app/api/homepage-stays/route.ts");
 assert.match(route,/getCachedFlightHotelProfiles/);
 assert.doesNotMatch(route,/getFreeHotelProfiles|refresh/);
 assert.doesNotMatch(route,/reserveNuiteeRefresh|readHotelContent/);
 const ui=read("src/components/home/HomepageSupplierRails.tsx");
 assert.match(ui,/\/api\/travel\/experiences/);
 assert.doesNotMatch(ui,/refresh:"1"/);
 assert.doesNotMatch(ui,/item\.price|row\.price|item\.stars/);
});

test("homepage local photos use the same optimized delivery as the working hero",()=>{
 const source=read("src/components/home/FlagshipDiscovery.tsx");
 assert.doesNotMatch(source,/\bunoptimized\b/);
 assert.match(source,/src=\{photo\.url\}/);
 assert.match(source,/src=\{card\.photo\.url\}/);
});

test("both supplier rails load when visible, distinguish errors, and offer an explicit retry",()=>{
 const ui=read("src/components/home/HomepageSupplierRails.tsx");
 assert.match(ui,/new IntersectionObserver/);assert.doesNotMatch(ui,/if\(kind!=="hotel"\|\|!anchor\.current/);
 assert.match(ui,/setUnavailable\(true\)/);assert.match(ui,/setRetry\(v=>v\+1\)/);
 const route=read("src/app/api/homepage-stays/route.ts");assert.match(route,/unavailable:true/);assert.match(route,/status:503/);
});
