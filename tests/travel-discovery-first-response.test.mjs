import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("discovery shells respond before catalog IO without duplicating the destination hero",()=>{
 const destinationShell=read("src/app/destinations/loading.tsx");
 const guideShell=read("src/app/guides/loading.tsx");
 assert.match(destinationShell,/role="status" aria-live="polite"/);
 assert.match(destinationShell,/aria-busy="true"/);
 assert.doesNotMatch(destinationShell,/<FeaturedDestinations|<TravelSectionNav|<main|<form|data-travel-hero/);
 assert.match(guideShell,/<DiscoveryStartingPoints kind="guides"/);
 for(const shell of [destinationShell,guideShell])assert.doesNotMatch(shell,/Opening|await|fetch\(/);
});

test("public directories use geography-matched reviewed media and a shared no-repeat ledger",()=>{
 const destinations=read("src/app/destinations/page.tsx");
 const guideHub=read("src/app/guides/page.tsx");
 const guideRail=read("src/components/travel/GuideDiscoveryRails.tsx");
 assert.match(destinations,/claimDestinationPhoto\(mediaSession,slot\+":pool",\{countryCode,slug:item\.slug,city:item\.title\}\)/);
 for(const section of ["results","featured","region:"])assert.ok(destinations.includes('"'+section+'"'));
 assert.match(guideHub,/mediaSession=\{mediaSession\}/);
 assert.match(guideHub,/mediaSession\.claimExisting\("guide-blog:/);
 assert.match(guideRail,/claimDestinationPhoto\(mediaSession,slot\+":pool",\{countryCode:item\.countryCode,city:item\.city\}\)/);
 assert.match(guideRail,/reviewedGuideRailPhoto\(item,media\.get\(slug\)\)/);
 assert.match(guideRail,/mediaSession\.claimExisting\(slot\+":legacy"/);
 assert.match(guideRail,/<PhotoCredits photos=\{credits\}/);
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
   if(name.endsWith(".module.css"))return {default:{}};
   if(name==="@/components/destination/GeoCityIntro")return {default:()=>null};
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
  try{Function("module","exports","require",js)(compiled,compiled.exports,deps);}catch(error){throw new Error(full+": "+error.message,{cause:error});}
  return compiled.exports;
 }
 const Featured=load("src/app/destinations/FeaturedDestinations.tsx").default;
 const Starter=load("src/components/travel/DiscoveryStartingPoints.tsx").default;
 const places=renderToStaticMarkup(React.createElement(Featured,{navigation:React.createElement("nav")}));
 assert.match(places,/<h1[^>]*>Featured Destinations<\/h1>/);
 assert.match(places,/action="\/destinations\/search"/);
 assert.match(places,/href="\/destinations\/mumbai\?country=India"/);
 assert.match(places,/href="\/destinations\?sort=name#discover"/);
 const cards=[...places.matchAll(/<article[^>]*data-photo-source[^>]*>(.*?)<\/article>/gs)];
 assert.ok(cards.length>=10);
 assert.ok(cards.every(card=>/<img[^>]*src="[^"]+"[^>]*>/.test(card[1])));
 assert.doesNotMatch(places,/Photo unavailable/);
 assert.match(places,/<details data-photo-credits/);

 const starter=renderToStaticMarkup(React.createElement(Starter,{kind:"guides"}));
 assert.match(starter,/<h1/);
 assert.match(starter,/Start with a city guide/);
 assert.match(starter,/href="\/guides\/mumbai"/);

 const Rails=load("src/components/travel/GuideDiscoveryRails.tsx").default;
 const media=new Map([["mumbai",{image_url:"https://upload.wikimedia.org/wikipedia/commons/london.jpg"}]]);
 const html=renderToStaticMarkup(React.createElement(Rails,{media}));
 const images=[...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map(match=>match[1]);
 const reviews=JSON.parse(read("public/images/destinations/attribution.json"));
 const approved=Array.isArray(reviews)?reviews:Object.values(reviews).flat();
 const paths=approved.filter(row=>row.file).map(row=>["/images/destinations/"+row.file,row]);
 const used=images.map(url=>new Map(paths).get(url)).filter(Boolean);
 assert.ok(used.some(p=>p.city==="Mumbai"&&p.countryCode==="IN"));
 assert.ok(used.filter(p=>p.city==="Paris"&&p.countryCode==="FR").length>=2);
 assert.equal(images.length,new Set(images).size);
 assert.equal(used.length,new Set(used.map(p=>p.sourcePage)).size);
 assert.doesNotMatch(html,/london\.jpg|Rights-approved photo pending/);
 assert.match(html,/creativecommons\.org/);
 assert.match(html,/href="\/guides\/australia"/);
});
