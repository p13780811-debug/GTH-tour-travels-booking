import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
const hero=read("src/components/real-estate/ExplorerHero.tsx");
const page=read("src/app/real-estate/page.tsx");
const campaign=read("src/components/real-estate/CampaignPromotions.tsx");
const carousel=read("src/components/real-estate/PortalCarousel.tsx");
const ecosystem=read("src/components/real-estate/EcosystemPromotions.tsx");

test("floating property search is readable on desktop and mobile, still submits the same search",()=>{
 assert.match(hero,/left-3 right-3 top-full z-20/);
 assert.match(hero,/!bg-\[var\(--bg\)\]/);
 assert.match(hero,/text-\[var\(--text\)\]/);
 assert.doesNotMatch(hero,/gth-glass !absolute/);
 assert.match(hero,/placeholder:!text-\[var\(--text-muted\)\]/);
 assert.match(hero,/onSearch\(query.trim\(\)\)/);
});
test("affiliate carousels keep swipe and auto-scroll but no outside arrow row",()=>{
 assert.doesNotMatch(campaign,/ADVERTISEMENT · Travelpayouts affiliate promotions/);
 assert.match(campaign,/showControls=\{false\}/);
 assert.match(carousel,/count>1&&showControls&&/);
 assert.match(carousel,/onScroll=/);
 assert.match(carousel,/setInterval/);
});
test("footer ad is distinct and placed immediately above the page footer without unverified hotel partners",()=>{
 for(const id of ["worldwide-hotels","airport-transfers","car-rentals"])assert.ok(campaign.includes(`id:"${id}"`));
 assert.match(campaign,/href=isHotel\?"\/hotels":partnerSearchHref\(item.kind,item.destination\)/);
 assert.match(campaign,/sponsored nofollow noopener noreferrer/);
 assert.match(campaign,/id:"airport-transfers",title:"Explore Singapore airport transfers"/);
 assert.ok(page.indexOf('<CampaignPromotions slot="planning" textOnly/>')>page.indexOf('className={styles.submit}'));
 assert.ok(page.indexOf('<CampaignPromotions slot="planning" textOnly/>')<page.indexOf('<BottomNav user={user} />'));
 assert.equal(page.split('<CampaignPromotions slot="discovery" textOnly/>').length,2);
 assert.equal(page.split('<CampaignPromotions slot="planning" textOnly/>').length,2);
});
test("ecosystem follows buyer tools and retains Travel and Tender controls in spacious mobile cards",()=>{
 assert.match(ecosystem,/gap-10 md:grid-cols-2 md:gap-4/);
 assert.match(ecosystem,/href="\/travel"/);
 assert.match(ecosystem,/href="\/tender"/);
 assert.doesNotMatch(page,/RegistryPhotoProjectsView|useRegistryPhotoProjects/);
 assert.ok(page.includes('<section id="buyer-tools"'));
 assert.ok(page.indexOf('<section id="buyer-tools"')<page.indexOf('<EcosystemPromotions textOnly />'));
 assert.match(page,/<BottomNav user=\{user\} \/>/);
});

test("Hero CTA keeps the same listing route and communicates that it is free without an overlapping badge",()=>{
 assert.match(hero,/href="\/real-estate\/post-property" aria-label="List your property for free"/);
 assert.match(hero,/List property for free<ArrowUpRight/);
 assert.doesNotMatch(hero,/text-white|bg-blue|>FREE<\/span>/);
 assert.match(hero,/aria-pressed=\{intent === item.value\}/);
 assert.match(hero,/flex-nowrap gap-1 overflow-x-auto/);
 assert.match(hero,/row.scrollLeft \+=/);
});
test("Real Estate portal keeps distinct registry, offers, filtering, compare, pagination and responsive navigation",()=>{
 for(const marker of ['{projectLookup}', 'aria-label="Property workspace"', 'aria-label="Property result pages"', '<DiscoveryFilters expanded', '<SavedSearches />','<ExplorerDialog state={dialog}', '<BottomNav user={user} />','<CampaignPromotions slot="discovery" textOnly/>', '<CampaignPromotions slot="planning" textOnly/>'])
   assert.ok(page.includes(marker),marker);
 assert.doesNotMatch(page,/RegistryDiscovery|registry-preview/);
 assert.ok(page.includes('href={"/real-estate/registry"}'));
 assert.ok(page.includes('/api/real-estate/search?'));
 assert.ok(page.includes('isPropertyVisualCard'));
 assert.ok(page.includes('const applyIntent = (value: string) =>'));
 assert.ok(page.includes('const updateSearch = (term: string) =>'));
});

test("hero prioritizes reviewed local imagery and keeps swipe, autoplay and keyboard pause without a photo overlay bar",()=>{
 const media=read("src/components/real-estate/HeroMedia.tsx");
 assert.match(media,/label="Property area photos" showControls=\{false\}/);
 assert.doesNotMatch(media,/overlayControls|<span[^>]+absolute/);
 assert.match(carousel,/!showControls.*focus:not-sr-only/);
 assert.match(media,/const scenes=PROPERTY_HERO_SCENES\.flatMap/);
 assert.match(media,/approvedPropertyHeroPhotos\.some/);
 assert.match(media,/Area photography and editorial illustrations, not photos of listed projects/);
 assert.match(media,/href=\{credit.sourcePage\}/);
 assert.match(media,/href=\{credit.licenseUrl\}/);
 const registry=read("src/lib/media/mediaRegistry.ts");
 const assets=JSON.parse(read("src/lib/media/location-assets.json")).assets;
 const photos=[...registry.matchAll(/id:"([^"]+)",label:"([^"]+)",src:"([^"]+)",locality:true/g)];
 assert.deepEqual(photos.map(([,id])=>id),["vashi-day","thane-day","mumbai-night"]);
 for(const [,id,,path] of photos){
   const record=assets.find(asset=>asset.path===path);
   assert.equal(record?.reviewStatus,"approved",id);
   assert.equal(record?.entity.country,"IN");
   const bytes=readFileSync("public"+path);
   assert.equal(bytes.length,record.bytes);
   assert.ok(bytes.length<150_000);
   assert.equal(bytes.toString("ascii",8,12),"WEBP");
 }
 assert.equal((registry.match(/locality:false/g)||[]).length,3);
 assert.match(page,/heroMediaUrls=\{heroMedia\}/);
 assert.match(campaign,/!textOnly&&<Image/);
 assert.match(ecosystem,/!textOnly&&<div/);
 assert.match(carousel,/setInterval/);
 assert.match(carousel,/onScroll=/);
 assert.match(carousel,/prefers-reduced-motion/);
 assert.match(carousel,/Pause \$/);
});
