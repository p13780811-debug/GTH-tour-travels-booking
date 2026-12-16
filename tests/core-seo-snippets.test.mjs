import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
const routes = ["page","travel/page","hotels/layout","destinations/page","flights/layout","transport/page","tours/page","activities/page","attractions/page","cars/page","transfers/page","real-estate/layout","tender/page","stadiums/page","tickets/page","about/page"];
test("core metadata has unique user-facing descriptions and matching OpenGraph copy",()=>{
 const seen = new Set();
 for(const route of routes){
  const source=read("src/app/"+route+".tsx");
  const block=source.slice(source.indexOf("export const metadata"));
  const description=block.match(/description\s*:\s*"([^"]+)"/)?.[1];
  assert.ok(description && description.length>=130 && description.length<=155,route);
  assert.ok(!seen.has(description),route); seen.add(description);
  if(route==="real-estate/layout"){
   // The protected estate layout has independent social metadata.
   assert.match(block,/openGraph:[\s\S]*?description: "Global property discovery with transparent project records, reviewed inventory and verification status\."/);
   continue;
  }
  assert.equal(block.match(/openGraph\s*:\s*\{[\s\S]*?description\s*:\s*"([^"]+)"/)?.[1],description,route);
 }
});
test("footer chrome is excluded from snippets and geo intro contains no engineering phrase",()=>{
 for(const path of ["sections/EcosystemFooter","home/FlagshipHome"]){
  assert.match(read("src/components/"+path+".tsx"),/<footer[\s\S]*?<div data-nosnippet=""/,path);
 }
 assert.doesNotMatch(read("src/components/destination/GeoCityIntro.tsx"),/No paid IP API/i);
});
test("remaining transport notices stay visible and excluded from snippets",()=>{
 for(const [file,text] of [["TravelpayoutsCarWidget","Always verify"],["TransportMarketplaceLanding","Photographs are representative"]]){
  const source=read("src/components/travel/"+file+".tsx");
  assert.ok(source.includes('<span data-nosnippet="">'+text),file);
  assert.doesNotMatch(source,/data-nosnippet=""[^>]*hidden/);
 }
});

test("transport page affiliate notices stay visible, linked and excluded from search snippets",()=>{
 for(const [route,phrase] of [["cars","Partner widgets may earn GTH PRO an affiliate commission."],["transfers","Affiliate disclosure: GTH PRO may earn a commission when you book through a partner."]]){
  const source=read("src/app/"+route+"/page.tsx");
  const notice=[...source.matchAll(/<p\b[^>]*data-nosnippet=""[^>]*>[\s\S]*?<\/p>/g)].find(match=>match[0].includes(phrase))?.[0];
  assert.ok(notice,route+" disclosure");
  assert.match(notice,/<Link href="\/affiliate-disclosure"/,route+" link");
  assert.doesNotMatch(notice,/<p\b[^>]*(?:\bhidden\b|aria-hidden="true")/,route+" visibility");
 }
});
