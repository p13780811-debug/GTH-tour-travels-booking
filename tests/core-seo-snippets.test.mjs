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
