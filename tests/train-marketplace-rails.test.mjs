import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {railPasses,railPassHandoffHref} from "../src/lib/travel/transport-console-data.ts";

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
