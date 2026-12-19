import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {load} from "./helpers/load-local-media.mjs";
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
 // The homepage owns each primary city/venue photo; approved alternates are separate.
 const originalPicks=manifest.assets.filter(p=>p.reviewStatus==="approved"&&p.category!=="property"&&p.file===p.entity.slug+"--1.webp"&&["dubai","mumbai","wankhede-stadium","kolkata","bangkok","tokyo","london","singapore"].includes(p.entity.slug));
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

test("exact scenic Manali and coastal Bali selections share the homepage-wide identity ledger",()=>{
 const home=read("src/components/home/FlagshipHome.tsx");
 const {homepageVisualAssets}=load("src/components/home/homepageVisuals.ts");
 const {createMediaResolverSession}=load("src/lib/media/mediaFactory.ts");
 const {withDestinationPhotoOriginals}=load("src/lib/media/destinationPhotoPool.ts");
 const {resolveLocationPhoto}=load("src/lib/media/locationMedia.ts");
 const {resolveHomepageDiscoveryPhoto}=load("src/components/home/homepageDiscoveryMedia.ts");
 const pillarPaths=[...home.matchAll(/image:\s*"(\/[^"]+\.(?:webp|jpg|svg))"/g)].map(m=>m[1]);
 const initial=[...homepageVisualAssets,...pillarPaths];
 const media=withDestinationPhotoOriginals(createMediaResolverSession(initial));
 const picks=[
  {city:"Dubai",country:"AE",href:"/hotels?city=Dubai&country=AE"},
  {city:"Mumbai",country:"IN",href:"/real-estate/registry?district=Mumbai%20City"},
  {city:"Mumbai",country:"IN",venue:"wankhede-stadium",href:"/stadiums/wankhede-stadium#match-day-plan"},
  {city:"Kolkata",country:"IN",href:"/tender?q=Kolkata"},
  {city:"Bangkok",country:"TH",href:"/tours?city=Bangkok"},
  {city:"Tokyo",country:"JP",href:"/hotels?city=Tokyo&country=JP"},
  {city:"London",country:"GB",href:"/destinations/london?country=United%20Kingdom"},
  {city:"Singapore",country:"SG",href:"/travel/airports/sin"},
 ];
 const selected=[...initial];
 for(const pick of picks){const photo=resolveLocationPhoto(media,"featured:"+pick.href,pick);assert.ok(photo,pick.city);selected.push(photo.url);}
 const expected={Manali:"/manali.jpg",Bali:"/images/hotels/bali-2.jpg"};
 const sections=JSON.parse(read("src/components/home/homepage-visual-library.json"));
 for(const section of sections.filter(s=>s.id!=="offers"&&s.id!=="world")){
  for(const card of section.cards){
   const photo=resolveHomepageDiscoveryPhoto(media,section.id+":"+card.title,card);
   if(["india","beach","mountains","island"].includes(section.id)){
    assert.equal(section.cards.length,6);
    assert.ok(photo?.url,card.title+" must survive all earlier homepage image reservations");
   }
   if(Object.hasOwn(expected,card.title))assert.equal(photo?.url,expected[card.title]);
   if(photo)selected.push(photo.url);
  }
 }
 const blobs=new Set();
 for(const path of selected){
  const bytes=readFileSync("public"+path);
  const hash=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  assert.ok(!blobs.has(hash),"Duplicate Git blob selected: "+path);
  blobs.add(hash);
 }
 assert.equal(blobs.size,selected.length);
});
test("photo docks remain local, bottom aligned and palette-safe; spotlight controls do not cover the CTA",()=>{
 const ui=read("src/components/home/HomepageVisualZones.tsx");
 const css=read("src/components/home/FlagshipHome.module.css");
 const home=read("src/components/home/FlagshipHome.tsx");
 const proof=read("src/components/home/HomeCapabilityProof.tsx");
 assert.doesNotMatch(ui,/gth-glass-strong/);
 assert.equal((ui.match(/styles\.photoDock\+"/g)||[]).length,3);
 assert.match(css,/\.site \.marketSection \.photoDock \{[^}]*inset:auto 0 0;[^}]*border:0;[^}]*background:transparent;[^}]*var\(--gth-navy-deep\)/);
 assert.doesNotMatch(ui,/gth-glass "\+styles\.photoDock/);
 assert.match(css,/\.campaignRail \{[^}]*gap:14px;[^}]*overflow-x:auto;[^}]*scroll-snap-type:x mandatory/);
 assert.match(css,/\.campaignRail > li \{[^}]*overflow:hidden/);
 assert.match(css,/\.site \.marketSection :is\(\.campaignCard,\.spotlight,\.splitPromo\) \{[^}]*width:100%;[^}]*min-width:0;[^}]*overflow:hidden/);
 assert.match(css,/\.site \.marketSection \.campaignCard \{ height:195px; min-height:0; aspect-ratio:auto;/);
 assert.match(css,/\.marketHero \{ height:300px; min-height:0;/);
 assert.match(css,/\.searchDock \{ width:calc\(100% - 20px\); margin-top:-40px;/);
 const hero=read("src/components/home/HomepageHero.tsx");
 assert.ok(hero.indexOf('className={styles.marketHero}')<hero.indexOf('className={styles.marketHeroPhotos}'));
 assert.ok(hero.indexOf('className={styles.marketHeroPhotos}')<hero.indexOf('</section>'));
 assert.ok(hero.indexOf('</section>')<hero.indexOf('className={styles.searchDock}'));
 assert.equal((ui.match(/className=\{styles\.editorialBadge\}/g)||[]).length,3);
 assert.match(ui,/data-spotlight-toggle aria-label=/);
 assert.match(css,/\.site \.marketSection \.spotlightControls \{[^}]*top:8px; right:8px/);
 assert.match(css,/\.site \.destinationLabel \{[^}]*linear-gradient[^}]*var\(--gth-silver\)/);
 assert.doesNotMatch(home,/Ask GTH AI|Plan match day|Find a verified next step/);
 assert.match(proof,/<details className=\{styles\.proofDirectory\}>/);
 assert.doesNotMatch(proof,/className=\{styles\.proofGrid\}|className=\{styles\.proofCard\}/);
 assert.match(css,/flex-flow: row nowrap/);
});
