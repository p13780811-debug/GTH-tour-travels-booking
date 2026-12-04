import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("featured mode is selected before directory reads; search and filters retain their routes",()=>{
 const page=readFileSync("src/app/destinations/page.tsx","utf8");
 const fallback=readFileSync("src/app/destinations/loading.tsx","utf8");
 assert.match(fallback,/<FeaturedDestinations navigation=\{<TravelSectionNav\/>\}\/>/);
 assert.match(page,/redirect\("\/destinations\/search\?"/);
 assert.ok(page.indexOf('if (destinationLandingMode(params)')<page.indexOf('const mappedPromise='));
 assert.match(page,/params\.set\("sort", sort\)/);
 assert.match(page,/canonical: "\/destinations"/);
});

test("featured mode renders eleven reviewed, distinct and attributable photos without the catalog",async()=>{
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
   if(name==="@/components/destination/GeoCityIntro")return {default:()=>null};
   if(name==="@/components/travel/TravelSectionNav")return {default:()=>React.createElement("nav",{"aria-label":"Travel categories"})};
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
 assert.equal(new Set(cards.map(c=>c.image)).size,cards.length);
 assert.equal(new Set(cards.map(c=>c.credit.sha256)).size,cards.length);
 const featureHtml=renderToStaticMarkup(React.createElement(featured.default));
 assert.match(featureHtml,/<h1[^>]*>Featured Destinations<\/h1>/);
 assert.match(featureHtml,/href="\/destinations\?sort=name#discover"/);
 assert.match(featureHtml,/action="\/destinations\/search"/);
 assert.match(featureHtml,/href="\/destinations\/mumbai\?country=India"/);
 assert.match(featureHtml,/\/images\/locations\/mumbai--1\.webp/);
 assert.match(featureHtml,/creativecommons\.org/);
 assert.doesNotMatch(featureHtml,/Photo unavailable|Illustrative visual/);
 const Loading=load("src/app/destinations/loading.tsx").default;
 const fallback=renderToStaticMarkup(React.createElement(Loading));
 assert.match(fallback,/role="status" aria-live="polite"[^>]*>Loading destination view/);
 assert.match(fallback,/aria-busy="true"/);
 assert.equal([...fallback.matchAll(/aria-label="Travel categories"/g)].length,1);
 assert.match(fallback,/Featured Destinations/);
 assert.match(fallback,/action="\/destinations\/search"/);
 assert.equal(new Set([...fallback.matchAll(/<img[^>]*src="([^"]+)"/g)].map(row=>row[1])).size,11);
});
