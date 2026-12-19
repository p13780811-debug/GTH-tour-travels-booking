import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {railPasses,railPassHandoffHref} from "../src/lib/travel/transport-console-data.ts";
import ts from "typescript";
import {journeyCityPhoto,journeyGalleryPhotoPaths} from "../src/lib/travel/journey-gallery-data.ts";

const source=readFileSync(new URL("../src/app/train/RailDiscovery.tsx",import.meta.url),"utf8");
const discovery=readFileSync(new URL("../src/components/travel/TransportDiscovery.tsx",import.meta.url),"utf8");
test("Transport campaigns and sights use local photos and tracked search",()=>{
  const cities=Array.from(discovery.split("const connections")[0].matchAll(/\["([A-Za-z ]+)","[^"]+","[^"]+"\]/g), match=>match[1]);
  assert.ok(cities.length>=36);
  for(const city of cities)assert.ok(existsSync(new URL("../public/images/cities/"+city.toLowerCase().replaceAll(" ","-")+".jpg",import.meta.url)),city);
  assert.match(discovery,/href=\{visualPartnerHref\(/);
  assert.doesNotMatch(discovery,/fetch\(|<iframe|<script|https?:\/\//);
  assert.match(discovery,/items.length===10/);
  assert.match(discovery,/slice\(0,6\)/);
});
test("Six standalone pages and the active transport tab share both rails",()=>{
  for(const path of ["bus","train","ferry","cars","transfers","cruises"]){
    const page=readFileSync(new URL("../src/app/"+path+"/page.tsx",import.meta.url),"utf8");
    assert.ok(page.includes("<TransportPromos mode=")&&page.includes("<TransportSights"),path);
  }
  const hub=readFileSync(new URL("../src/components/travel/TransportMarketplaceLanding.tsx",import.meta.url),"utf8");
  assert.match(hub,/<TransportPromos mode=\{active.id\}/);
  assert.match(hub,/<TransportSights exclude=/);
});
test("Pass cards use each approved pass identifier, no arbitrary destination",()=>{
  assert.match(source,/href=\{railPassHandoffHref\(pass.id\)\}/);
  assert.equal(railPasses.length,4);
  for(const pass of railPasses)assert.equal(railPassHandoffHref(pass.id),"/go/transport/reserve?pass="+pass.id);
});

test("Transport rails share the new-photo budget without repeating existing gallery and showcase images",()=>{
  const evaluate=(content,modules)=>{
    const exports={};
    const built=ts.transpileModule(content,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
    new Function("require","exports",built)(id=>modules[id]??{},exports);
    return exports;
  };
  const {selectTransportDiscovery}=evaluate(discovery,{"@/lib/travel/journey-gallery-data":{journeyCityPhoto}});
  const transferCatalog=readFileSync(new URL("../src/lib/travel/transferHubCatalog.ts",import.meta.url),"utf8");
  const {transferJourneyCategories,transferAirportSpotlights,transferSuppliers}=evaluate(transferCatalog,{"../router/deepLinkFactory":{approvedDiscoveryHref:x=>x}});
  const transferShowcase=[...transferJourneyCategories,...transferAirportSpotlights,...transferSuppliers].map(x=>x.image);
  const cityPath=([city])=>journeyCityPhoto(city.toLowerCase().replaceAll(" ","-"));
  for(const [mode,gallery] of [["train","train"],["bus","bus"],["ferry","ferry"],["cars","cars"],["transfer","transfers"],["cruise",null]]){
    const existing=new Set([...(gallery?journeyGalleryPhotoPaths(gallery):[]),...(mode==="transfer"?transferShowcase:[])]);
    const {items,sights}=selectTransportDiscovery(mode,[...existing]);
    assert.equal(items.length,10,mode);
    assert.equal(sights.length,6,mode);
    const newPaths=[...items,...sights].map(cityPath);
    assert.equal(new Set(newPaths).size,newPaths.length,mode);
    assert.ok(newPaths.every(path=>!existing.has(path)),mode);
  }
  assert.ok(journeyGalleryPhotoPaths("train").includes(journeyCityPhoto("seoul")));
  assert.match(source,/createMediaResolverSession\(reservedPhotos\)/);
  assert.match(source,/cover&&<Image src=\{cover\}/);
});

test("Train reserves reviewed partner-banner artwork before choosing rail-pass covers",()=>{
  const train=readFileSync(new URL("../src/app/train/page.tsx",import.meta.url),"utf8");
  assert.match(train,/resolveBanners\("train",bannerMedia\)\.map\(\(\{photo\}\)=>photo\.url\)/);
  assert.match(train,/<RailDiscovery reservedPhotos=\{reservedPhotos\}\/>/);
  assert.match(train,/<PartnerSpotlight placement="train" mediaSession=\{bannerMedia\}\/>/);
});
