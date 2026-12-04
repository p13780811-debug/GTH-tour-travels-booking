import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const root=new URL("../",import.meta.url);
const load=p=>readFileSync(new URL(p,root),"utf8");
const mega=load("src/app/mega-aggregator/page.tsx");
const homepage=load("src/app/page.tsx");
const hero=load("src/components/HeroSlider.tsx");
const nav=load("src/components/Navbar.tsx");
const mobile=load("src/components/MobileNav.tsx");
const pillars=load("src/components/sections/EcosystemPillars.tsx");
const footer=load("src/components/sections/EcosystemFooter.tsx");
const tender=load("src/app/tender/page.tsx");

test("ecosystem homepage uses one responsive hero and preserves four pillars",()=>{
  assert.doesNotMatch(mega, /<HeroSlider \/>/);
  assert.equal((mega.match(/<EcosystemHeroCarousel gateway \/>/g)||[]).length,1);
  assert.match(mega, /<EcosystemPillars gateway \/>/);
  assert.doesNotMatch(mega, /<EcosystemFooter \/>/);
  assert.match(mega, /canonical: "\/mega-aggregator"/);
  for(const name of ["Tours & Travels","Real Estate","Tenders","Tickets & Events"])assert.ok(pillars.includes(name));
  assert.doesNotMatch(mega, /href="\/(partners|studios|about|careers|cookies|security)"/);
  assert.doesNotMatch(mega, /Exclusive Mega Deals/);
});

test("all internal four-pillar entry points lead to existing routes",()=>{
 const sources=[mega,hero,nav,mobile,pillars,footer,tender];
 const links=[];
 for(const s of sources){
   for(const m of s.matchAll(/(?:href:|href=)\s*["'](\/[^"'?#]*)/g)){
     links.push(m[1]);
   }
 }
 for(const href of new Set(links)){
   const page="src/app"+(href==="/"?"/page.tsx":href+"/page.tsx");
   const parts=href.split("/").filter(Boolean);
   const dynamicRoutes=["[slug]","[id]"].map(param=>"src/app/"+parts.map((part,i)=>i===parts.length-1?param:part).join("/")+"/page.tsx");
   assert.ok([page,...dynamicRoutes].some(path=>existsSync(new URL(path,root))),href+" must point to a real route");
 }
 assert.match(footer,/heading: "Tenders & Intelligence"/);
 assert.match(nav,/href: "\/mega-aggregator"/);
 assert.match(hero,/href: "\/train"/);
 assert.match(hero,/href: "\/ai-trip"/);
 assert.doesNotMatch(hero,/href: "\/rail"/);
 assert.doesNotMatch(hero,/href: "\/ai-trips"/);
});

test("approved Real Estate route and slider design remain independent",()=>{
 const source=load("src/components/LayoutWrapper.tsx");
 assert.match(source,/<EcosystemFooter \/>/);
 assert.doesNotMatch(source, /pathname !== "\/mega-aggregator"/);
 assert.match(source,/const isRealEstate = pathname\?\.startsWith\("\/real-estate"\)/);
 assert.match(nav,/EstateHeader/);
 assert.match(tender,/searchPublicTenders/);
 assert.match(tender,/t\("noResults"\)/);
 assert.match(load("src/lib/tender/i18n.ts"),/No tenders available for this area/);
 assert.match(tender,/t\("officialSources"\)/);
 assert.match(load("src/lib/tender/i18n.ts"),/Official procurement portals/);
});

test("flagship homepage is separate from the working ecosystem gateway",()=>{
  assert.ok(homepage.includes('import FlagshipHome from "@/components/home/FlagshipHome";'));
  assert.ok(homepage.includes('return <FlagshipHome />;'));
  assert.ok(homepage.includes('canonical: "/"'));
  assert.ok(!homepage.includes("GTHHomeV13"));
  assert.ok(!homepage.includes("<MegaAggregator />"));
  assert.ok(mega.includes('<EcosystemHeroCarousel gateway />'));
  assert.ok(mobile.includes('href: "/app", appHref: "/app"'));
  assert.match(load("src/app/app/ecosystem/page.tsx"),/redirect\("\/app"\)/);
  assert.ok(footer.includes('href="/"'));
});

test("ecosystem pillar cards reuse the actual flagship photos by category",()=>{
  const flagship=load("src/components/home/FlagshipHome.tsx");
  const source=load("src/components/sections/EcosystemPillars.tsx");
  for(const asset of [
    "/images/travel.jpg",
    "/images/real-estate.jpg",
    "/images/tender.jpg"
  ]){
    assert.ok(flagship.includes('image: "'+asset+'"'),"flagship missing "+asset);
    assert.ok(source.includes('image: "'+asset+'"'),"ecosystem missing "+asset);
    assert.equal(source.split('image: "'+asset+'"').length-1,1,"duplicate pillar image "+asset);
  }
  for(const reused of ["/dubai.jpg","/images/cities/dubai.jpg","/images/cities/maldives.jpg"]){
    assert.ok(!source.includes('image: "'+reused+'"'),"stale pillar image "+reused);
  }
});
