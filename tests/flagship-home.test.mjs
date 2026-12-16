import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {createHash} from "node:crypto";
import sharp from "sharp";

const source = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const home = source("src/app/page.tsx");
const flagship = source("src/components/home/FlagshipHome.tsx");
const carousel = source("src/components/home/HomepageHero.tsx");
const visuals = source("src/components/home/homepageVisuals.ts");
const css = source("src/components/home/FlagshipHome.module.css");
const mega = source("src/app/mega-aggregator/page.tsx");
const navbar = source("src/components/Navbar.tsx");
const shell = source("src/components/LayoutWrapper.tsx");

test("hero visibly spells GTH PRO with a decorative globe, without hiding the O", () => {
  const heading = flagship.split('id="flagship-heading"')[1]?.split("</h1>")[0] ?? "";
  assert.ok(heading.includes('brandSilver}>GTH</span>'));
  assert.ok(heading.includes('brandGold}>PRO</span>'));
  assert.ok(!heading.includes('className="sr-only">O</span>'));
  assert.ok(heading.includes("<BrandGlobe />"));
  assert.ok(flagship.includes('aria-hidden="true" focusable="false"'));
  assert.ok(css.includes(".brandPro { position: relative;"));
  assert.ok(css.includes(".brandGlobe { position: absolute;"));
});

test("root is the cinematic flagship, not the previous demo or mega aggregator", () => {
  assert.match(home, /return <FlagshipHome \/>/);
  assert.doesNotMatch(home, /GTHHomeV13|MegaAggregator/);
  assert.match(flagship, /Global Intelligence Ecosystem/);
  assert.match(flagship, /function BrandGlobe\(\)/);
  assert.match(flagship, /<HomepageHero countries=\{HOTEL_COUNTRIES\}/);
  assert.match(carousel, /className=\{styles\.marketHero\}/);
  assert.match(carousel, /heroSlides\.map/);
  assert.match(carousel, /4500/);
  assert.match(carousel, /prefers-reduced-motion: reduce/);
  assert.equal([...visuals.split("export const campaigns")[0].matchAll(/"(\/images\/[^"]+\.jpg)"/g)].length,6);
  for (const name of ["Real Estate", "Travel", "Tender", "Worldwide Tickets"]) assert.ok(flagship.includes(name));
  assert.match(css, /\.pillars[\s\S]*grid-template-columns:\s*repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
});

test("working mega-aggregator remains reachable at its own ecosystem route", () => {
  assert.doesNotMatch(mega, /<HeroSlider \/>/);
  assert.equal((mega.match(/<EcosystemHeroCarousel gateway \/>/g)||[]).length,1);
  assert.match(mega, /<EcosystemPillars gateway \/>/);
  assert.match(mega, /canonical: "\/mega-aggregator"/);
  assert.match(flagship, /href="\/mega-aggregator"/);
  assert.match(navbar, /name: "Ecosystem", href: "\/mega-aggregator"/);
  assert.match(navbar, /pathname === "\/" \|\| pathname === "\/app"\) return null/);
  assert.match(shell, /const isFlagship = pathname === "\/"/);
  assert.match(shell, /!isRealEstate && !isFlagship/);
});

test("flagship links to genuine working routes instead of fixture/demo results", () => {
  assert.doesNotMatch(flagship, /from ["\x27][^"\x27]*\/data\/opportunities|setExplorer|illustrative project|mockListings/i);
  const links = [...flagship.matchAll(/href:\s*"(\/[^"]+)"|href="(\/[^"]+)"/g)]
    .map(match => match[1] ?? match[2]);
  for (const href of new Set(links)) {
    assert.ok(existsSync(new URL("src/app" + (href === "/" ? "/page.tsx" : href + "/page.tsx"), new URL("../", import.meta.url))), "Missing linked route: " + href);
  }
});

test("original buttons and approved Real Estate scope remain unchanged", () => {
  const shared=source("src/app/globals.css");
  const estate=source("src/app/real-estate/layout.tsx");
  for (const item of [".gth-btn-gold",".gth-glass-strong","--glow-gold"])assert.ok(shared.includes(item));
  assert.match(estate, /styles\.estateScope/);
  assert.doesNotMatch(estate,/FlagshipHome/);
});

test("flagship can ship only with all five exact approved ZIP photographs", () => {
  const folder = new URL("public/images/", new URL("../", import.meta.url));
  for (const file of ["global-earth.jpg", "global-city.jpg", "real-estate.jpg", "travel.jpg", "tender.jpg"]) {
    assert.ok(existsSync(new URL(file, folder)),
      "Approved homepage asset missing: public/images/" + file);
  }
  assert.doesNotMatch(flagship, /fallback=|approvedImage|images\/mega\/tours\.jpg|\/dubai\.jpg/);
  assert.doesNotMatch(css, /images\.unsplash\.com|images\/cities\/dubai\.jpg/);
  assert.match(css, /@keyframes flagshipEarthReveal/);
  assert.match(css, /\.scrollCue \{/);
});

test("official animated logo is wired from the existing approved brand footage", () => {
  const brand = source("src/components/brand/BrandVideo.tsx");
  assert.match(flagship, /import BrandVideo from "@\/components\/brand\/BrandVideo"/);
  assert.match(flagship, /name="logo-motion"/);
  assert.match(flagship, /controls=\{false\} loop=\{true\}/);
  assert.match(css, /\.headerVideoMedia\s*\{/);
  assert.match(brand, /\/brand\/\$\{name\}\.mp4/);
  for (const filename of ["logo-motion.mp4", "logo-motion.jpg"]) {
    assert.ok(existsSync(new URL("../public/brand/" + filename, import.meta.url)), filename + " must exist");
  }
});

test("phone-only compact three-pillar swipe leaves desktop hero and footer intact", () => {
  const section = css.slice(css.indexOf("/* OFFICIAL GTH PRO MOTION LOGO"));
  assert.match(section, /@media \(max-width: 680px\)/);
  assert.match(section, /grid-auto-flow: column/);
  assert.match(section, /grid-auto-columns: minmax\(0, 83vw\)/);
  assert.match(section, /scroll-snap-type: x mandatory/);
  assert.match(section, /height: clamp\(350px, 97vw, 405px\)/);
  assert.match(section, /grid-template-columns: repeat\(4, minmax\(0,1fr\)\)/);
  assert.doesNotMatch(section, /\.hero\s*\{|\.cityFooter\s*\{/);
});


test("feature label contrast defeats global navigation color, without changing shared design", () => {
  const globalStyles = source("src/app/globals.css");
  assert.match(globalStyles, /nav span,[\s\S]*?nav a\s*\{\s*color:\s*var\(--text\)/);
  assert.match(css, /--text:\s*#f8f9fe/);
  assert.match(css, /\.site \.feature,\s*\.site \.feature span\s*\{[\s\S]*?color:\s*#f8fbff/);
  assert.match(css, /\.site \.feature span\s*\{[\s\S]*?word-break:\s*normal/);
  assert.match(css, /\.site \.feature span\s*\{[\s\S]*?hyphens:\s*none/);
  assert.doesNotMatch(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /grid-auto-flow:\s*column/);
  assert.match(css, /scroll-snap-type:\s*x mandatory/);
});


test("hero has one clear platform navigation and borderless tabs", () => {
  const hero = flagship.slice(flagship.indexOf("<HomepageHero "), flagship.indexOf("<CampaignRail />"));
  assert.match(carousel, /aria-labelledby="flagship-heading"/);
  assert.doesNotMatch(hero, /styles\.sectorNav/);
  assert.doesNotMatch(css, /\.sectorNav/);
  for (const href of ["/real-estate", "/travel", "/tender", "/tickets"]) {
    assert.equal(hero.split('href="' + href + '"').length - 1, 1, href + " appears once in the hero navigation");
  }
  assert.match(css, /\.topNav a\s*\{[^}]*border:\s*0;/);
  assert.match(css, /\.topNav a\s*\{[^}]*box-shadow:\s*none;/);
  assert.match(css, /\.topNav a\s*\{[^}]*background:\s*transparent;/);
  assert.match(carousel, /IDEAS TO IMPACT/);
  assert.doesNotMatch(hero, /<span>Ideas<\/span><span>Technology<\/span>/);
  assert.match(css, /\.motto\s*\{[^}]*font-style:\s*normal;/);
  assert.doesNotMatch(css, /transform:\s*rotate\(-9deg\)/);
  assert.match(flagship, /href="\/mega-aggregator"/);
});


test("new flagship floating master search routes every platform through existing /search", () => {
  const search = source("src/app/search/page.tsx");
  assert.match(flagship, /role="search" aria-label="GTH PRO Master Search"/);
  assert.match(flagship, /action="\/search" method="get"/);
  assert.match(flagship, /name="q" required maxLength=\{100\}/);
  assert.match(flagship, /name="category" defaultValue="all"/);
  for (const cat of ["property", "hotel", "flight", "tour", "destination", "tender", "ticket", "blog"]) {
    assert.ok(flagship.includes('value="' + cat + '"'), "Missing searchable category: " + cat);
  }
  assert.match(css, /\.masterSearch\s*\{/);
  assert.match(css, /\.masterSearchField\s*\{/);
  assert.match(css, /\.masterSearchSubmit\s*\{/);
  assert.match(css, /@media \(max-width: 680px\)[\s\S]*?\.masterSearch\s*\{/);
  assert.match(search, /export default async function MasterSearchResults/);
  assert.match(search, /const params = await searchParams/);
  assert.match(search, /redirect\(targetFor\(intent, query\)\)/);
  assert.match(search, /robots: \{ index: false, follow: true \}/);
});

test("master search targets existing filtered pages without placeholder destinations or prices", () => {
  const search = source("src/app/search/page.tsx");
  for (const route of ["/real-estate", "/hotels", "/flights", "/tours", "/destinations", "/tender", "/tickets", "/blog"]) {
    assert.ok(route==="/hotels"?search.includes('"/hotels?"')&&search.includes('view:"booking"'):search.includes('"' + route + '"'), "Missing real search route " + route);
    assert.ok(existsSync(new URL("../src/app" + route + "/page.tsx", import.meta.url)), "Route not found: " + route);
  }
  assert.match(search, /new URLSearchParams/);
  assert.match(search, /if \(category === "hotel"\) \{/);
  assert.match(search, /knownCity \|\| after \|\| before \? "city" : "name"/);
  assert.match(search, /hotelMatches\.map/);
  assert.match(search, /tenderMatches\.map/);
  assert.match(search, /searchPublicTenders/);
  assert.match(search, /if \(category === "tender"\)/);
  assert.match(search, /if \(category === "property"\)/);
  assert.match(search, /if \(category === "flight"\)/);
  assert.match(search, /destinations\.filter/);
  assert.match(search, /blogs\.filter/);
  assert.doesNotMatch(search, /getCleanCity|split\(" "\)\[0\]|images\.unsplash\.com|const rawQuery = .*"dubai"/);
  assert.doesNotMatch(search, /guaranteed fares|mock price|demo records/i);
});

test("search enhancement leaves approved hero photography, three pillars and global styles intact", () => {
  assert.match(flagship, /BrandVideo name="logo-motion"/);
  assert.match(flagship, /FlagshipImage src=\{image\}/);
  assert.match(flagship, /className=\{styles\.cityFooter\}/);
  assert.match(css, /\.earth::before[\s\S]*?global-earth\.jpg/);
  assert.match(css, /\.cityFooter::before[\s\S]*?global-city\.jpg/);
  assert.match(css, /grid-auto-flow: column/);
  const shared = source("src/app/globals.css");
  assert.ok(shared.includes(".gth-btn-gold"));
  assert.ok(shared.includes(".gth-glass-strong"));
});


test("phone or virtual tablet viewport cannot squeeze three pillar columns", () => {
  const layout = source("src/app/layout.tsx");
  assert.match(layout, /export const viewport: Viewport = \{ width: "device-width", initialScale: 1, viewportFit: "cover" \}/);
  assert.match(css, /@media \(max-width: 1199px\)/);
  const mobile = css.slice(css.indexOf("Responsive correction: never render three compressed posters"));
  assert.match(mobile, /\.pillars\s*\{[\s\S]*?display: flex/);
  assert.match(mobile, /flex-flow: row nowrap/);
  assert.match(mobile, /scroll-snap-type: x mandatory/);
  assert.match(mobile, /\.pillar\s*\{[\s\S]*?flex: 0 0 min\(86vw, 680px\)/);
  assert.match(mobile, /@media \(max-width: 680px\)/);
  assert.match(mobile, /flex: 0 0 calc\(100vw - 48px\)/);
  assert.match(mobile, /\.featureTray\s*\{[^\n]*height: 89px/);
  assert.match(mobile, /word-break: normal/);
});

test("entity master search returns real hotel name matches and verified-source tender details", () => {
  const search = source("src/app/search/page.tsx");
  const hotelApi = source("src/app/api/hotels/route.ts");
  const hotelPage = source("src/app/hotels/page.tsx");
  assert.match(search, /const knownCity = destinations\.some/);
  assert.match(search, /knownCity \|\| after \|\| before \? "city" : "name"/);
  assert.match(search, /db\.from\("hotels"\)/);
  assert.match(search, /db\.from\("hotel_catalog"\)/);
  assert.match(search, /db\.from\("properties"\)/);
  assert.match(search, /propertyMatches\.map/);
  assert.match(search, /searchPublicTenders\(\{ q: query/);
  assert.match(search, /href=\{"\/tender\/" \+ item\.id\}/);
  assert.match(hotelApi, /if \(name\) supplierQuery = supplierQuery\.ilike\("name", nameLike\)/);
  assert.match(hotelApi, /if \(name\) catalogQuery = catalogQuery\.ilike\("name", nameLike\)/);
  assert.match(hotelPage, /name:nameFilter/);
  assert.match(hotelPage, /hotelParamsFor\(nextPage\)/);
  assert.match(search, /No matching published record found/);
  assert.doesNotMatch(search, /invented listings|mock results|fake hotel inventory/);
});

test("all six homepage hero images are distinct high-resolution landscape originals",async()=>{
  const images=[...visuals.split("export const campaigns")[0].matchAll(/"(\/images\/[^"]+\.jpg)"/g)].map(match=>match[1]);
  assert.equal(images.length,6);
  const hashes=new Set();
  for(const path of images){
    const buffer=readFileSync(new URL("../public"+path,import.meta.url));
    const metadata=await sharp(buffer).metadata();
    assert.ok(metadata.width>=1200&&metadata.height>0&&metadata.width/metadata.height>=1.45,path+" must be a wide high-resolution source");
    const hash=createHash("sha256").update(buffer).digest("hex");
    assert.ok(!hashes.has(hash),"Duplicate hero image: "+path);
    hashes.add(hash);
  }
});
