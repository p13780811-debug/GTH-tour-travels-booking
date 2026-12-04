import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("both public discovery shells offer useful crawlable content before catalog IO resolves",()=>{
 for(const kind of ["destinations","guides"]){
  const shell=read("src/app/"+kind+"/loading.tsx");
  assert.ok(kind==="destinations"?shell.includes("<FeaturedDestinations/>"):shell.includes('kind="'+kind+'"'));
  assert.doesNotMatch(shell,/Opening|await|fetch\(/);
 }
 const first=read("src/components/travel/DiscoveryStartingPoints.tsx");
 assert.match(first,/<h1/);
 assert.ok(first.includes('/destinations/mumbai?country=India'));
 assert.ok(first.includes('/guides/mumbai'));
 assert.ok(first.includes('<form role="search" action="/destinations/search" method="get"'));
 assert.doesNotMatch(first,/use client|useEffect|fetch\(/);
});

test("public directories use geography-matched reviewed media and a shared no-repeat ledger",()=>{
 const destinations=read("src/app/destinations/page.tsx");
 const guideHub=read("src/app/guides/page.tsx");
 const guideRail=read("src/components/travel/GuideDiscoveryRails.tsx");
 assert.match(destinations,/resolveLocationPhoto\(mediaSession,.*\{city:item.title,country\}/);
 for(const section of ["results","featured","region:"])assert.ok(destinations.includes('"'+section+'"'));
 assert.match(guideHub,/photoSession=\{photoSession\}/);
 assert.match(guideHub,/photoSession\.claimExisting\("guide-article:/);
 assert.match(guideRail,/city:item\.city,country:item\.countryCode/);
 assert.match(guideRail,/photoSession\?undefined:media\.get\(slug\)/);
 assert.match(guideRail,/localPhoto\?\.credit.*DiscoveryPhotoCredit/);
 assert.match(read("src/components/destination/DestinationExplorerResults.tsx"),/\{visual&&<Link/);
});

test("discovery starters and city cards render navigable HTML without the catalog",async()=>{
 const {renderToStaticMarkup}=await import("react-dom/server");
 const React=(await import("react")).default;
 const {createRequire}=await import("node:module");
 const requireModule=createRequire(import.meta.url);
 const {default:ts}=await import("typescript");
 const path=(await import("node:path")).default;
 const {existsSync}=await import("node:fs");
 const moduleCache=new Map();
 function load(file){
  const full=path.resolve(file);
  if(moduleCache.has(full))return moduleCache.get(full).exports;
  const compiled={exports:{}};
  moduleCache.set(full,compiled);
  const deps=name=>{
   if(["@/components/destination/GeoCityIntro","@/components/travel/TravelSectionNav"].includes(name))return {default:()=>null};
   if(name==="next/link")return {default:({href,children,className})=>React.createElement("a",{href,className},children)};
   if(name==="next/image")return {default:({src,alt})=>React.createElement("img",{src,alt})};
   if(name==="@/components/tours/TourCarousel")return {default:({children})=>React.createElement("div",{},children)};
   if(name.startsWith(".")||name.startsWith("@/")){
    const unresolved=name.startsWith("@/")?path.resolve("src",name.slice(2)):path.resolve(path.dirname(full),name);
    const actual=[unresolved,unresolved+".ts",unresolved+".tsx",unresolved+".json"].find(existsSync);
    if(!actual)throw new Error("Missing "+name);
    return actual.endsWith(".json")?{default:JSON.parse(readFileSync(actual,"utf8"))}:load(actual);
   }
   return requireModule(name);
  };
  const js=ts.transpileModule(readFileSync(full,"utf8"),{fileName:full,compilerOptions:{
   module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,
  }}).outputText;
  Function("module","exports","require",js)(compiled,compiled.exports,deps);
  return compiled.exports;
 }
 const Starter=load("src/components/travel/DiscoveryStartingPoints.tsx").default;
 for(const mode of ["destinations","guides"]){
  const body=renderToStaticMarkup(React.createElement(Starter,{kind:mode}));
  assert.match(body,/<h1/);
  assert.match(body,/Start with a city guide/);
  assert.match(body,mode==="guides"?/href="\/guides\/mumbai"/:/action="\/destinations\/search"/);
 }
 const Landing=load("src/app/destinations/landing-mode.ts");
 assert.equal(Landing.destinationLandingMode({}),"featured");
 assert.equal(Landing.destinationLandingMode({lang:"en"}),"featured");
 assert.equal(Landing.destinationLandingMode({sort:"name"}),"directory");
 assert.equal(Landing.destinationLandingMode({sort:"country"}),"directory");
 for(const query of [{country:"India"},{region:"Asia"},{page:"2"},{view:"list"}])
  assert.equal(Landing.destinationLandingMode(query),"directory");
 const featured=load("src/app/destinations/FeaturedDestinations.tsx");
 const cards=featured.reviewedFeaturedDestinations();
 assert.equal(cards.length,11,"every configured featured place must have an eligible image");
 assert.equal(new Set(cards.map(c=>c.resolvedVisual)).size,cards.length);
 assert.equal(new Set(cards.map(c=>c.visualCredit.sha256)).size,cards.length);
 const featureHtml=renderToStaticMarkup(React.createElement(featured.default));
 assert.match(featureHtml,/<h1[^>]*>Featured Destinations<\/h1>/);
 assert.match(featureHtml,/href="\/destinations\?sort=name#discover"/);
 assert.match(featureHtml,/action="\/destinations\/search"/);
 assert.match(featureHtml,/href="\/destinations\/mumbai\?country=India"/);
 assert.match(featureHtml,/\/images\/locations\/mumbai--1\.webp/);
 assert.match(featureHtml,/creativecommons\.org/);
 assert.doesNotMatch(featureHtml,/Photo unavailable|Illustrative visual/);
 const {createMediaResolverSession}=load("src/lib/media/mediaFactory.ts");
 const Rails=load("src/components/travel/GuideDiscoveryRails.tsx").default;
 const media=new Map([["mumbai",{image_url:"https://upload.wikimedia.org/wikipedia/commons/london.jpg"}]]);
 const html=renderToStaticMarkup(React.createElement(Rails,{media,photoSession:createMediaResolverSession()}));
 const images=[...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map(match=>match[1]);
 assert.ok(images.includes("/images/locations/mumbai--1.webp"));
 assert.ok(images.includes("/images/locations/paris--1.webp"));
 assert.ok(images.includes("/images/locations/paris--2.webp"));
 assert.equal(images.length,new Set(images).size);
 assert.doesNotMatch(html,/london\.jpg|Rights-approved photo pending/);
 assert.match(html,/creativecommons\.org/);
 assert.match(html,/href="\/guides\/australia"/);
});
