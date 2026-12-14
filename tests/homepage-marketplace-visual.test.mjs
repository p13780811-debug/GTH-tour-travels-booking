import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("customer marketplace precedes the cinematic brand and uses existing local photos",()=>{
 const home=read("src/components/home/FlagshipHome.tsx");
 assert.ok(home.indexOf("<HomepageSearchConsole />")<home.indexOf("<FlagshipDiscovery"));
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
 assert.doesNotMatch(route,/getFreeHotelProfiles|reserveNuiteeRefresh|readHotelContent/);
 const ui=read("src/components/home/HomepageSupplierRails.tsx");
 assert.match(ui,/\/api\/travel\/experiences/);
 assert.doesNotMatch(ui,/item\.price|row\.price|item\.stars/);
});
