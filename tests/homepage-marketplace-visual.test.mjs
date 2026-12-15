import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("one cinematic hero precedes the integrated marketplace and uses distinct existing local photos",()=>{
 const home=read("src/components/home/FlagshipHome.tsx");
 const hero=read("src/components/home/HomepageHero.tsx");
 const visuals=read("src/components/home/homepageVisuals.ts");
 const order=["<HomepageHero ","<CampaignRail />",'<HomepagePhotoRail kind="hotel"/>',"<SpotlightBanner />",'<HomepagePhotoRail kind="activity"/>',"<TrendingBento />","<SplitPromos />","<FlagshipDiscovery","<section className={styles.intelligenceSection}","<PartnerSpotlight","<footer"];
 for(let i=0;i<order.length;i++){
  assert.ok(home.includes(order[i]),order[i]);
  if(i)assert.ok(home.indexOf(order[i-1])<home.indexOf(order[i]),order[i]);
 }
 assert.equal((home.match(/id="flagship-heading"/g)||[]).length,1);
 assert.equal((hero.match(/<HomepageSearchConsole /g)||[]).length,1);
 assert.ok(hero.indexOf("styles.marketHero")<hero.indexOf("styles.searchDock"));
 assert.match(home,/<main className=\{styles\.site\}/);
 assert.doesNotMatch(home,/<main[^>]*gth-master-home/);
 assert.match(home,/reserved=\{\[\.\.\.homepageVisualAssets,\.\.\.pillars\.map/);
 const paths=[...visuals.matchAll(/"(\/[^"]+\.(?:webp|jpg|svg))"/g)].map(m=>m[1]).concat([...home.matchAll(/image:\s*"(\/[^"]+\.(?:webp|jpg|svg))"/g)].map(m=>m[1]));
 assert.equal(paths.length,23);
 assert.equal(new Set(paths).size,23);
 for(const p of paths)assert.ok(existsSync("public"+p),p);
 const pickSource=read("src/components/home/FlagshipDiscovery.tsx").split("const picks = [")[1].split("];")[0];
 const manifest=JSON.parse(read("src/lib/media/location-assets.json"));
 const originalPicks=manifest.assets.filter(p=>p.reviewStatus==="approved"&&["dubai","mumbai","wankhede-stadium","kolkata","bangkok","tokyo","london","singapore"].includes(p.entity.slug));
 assert.equal(originalPicks.length,8);
 assert.equal((pickSource.match(/href:/g)||[]).length,8);
 for(const p of originalPicks)assert.ok(!paths.includes(p.path),"Discovery image reserved by new zone: "+p.path);
 assert.ok(existsSync("public/images/locations/paris--2.webp"));
 const sections=JSON.parse(read("src/components/home/homepage-visual-library.json"));
 for(const id of ["offers","stays","world","india","beach","mountains","transport","events","business"])assert.ok(sections.some(s=>s.id===id));
 const editorialPaths=sections.flatMap(s=>s.cards.map(c=>c.editorial).filter(Boolean));
 assert.equal(editorialPaths.length,new Set(editorialPaths).size);
 for(const p of editorialPaths)assert.ok(existsSync("public"+p),p);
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
