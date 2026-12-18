import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {railPasses,railPassHandoffHref} from "../src/lib/travel/transport-console-data.ts";

const source=readFileSync(new URL("../src/app/train/RailDiscovery.tsx",import.meta.url),"utf8");
test("Ten stopovers and six sights use distinct local photos and tracked search",()=>{
  const cities=Array.from(source.matchAll(/\["([A-Za-z]+)","[^"]+","[^"]+"\]/g), match=>match[1]);
  assert.equal(cities.length,16);
  assert.equal(new Set(cities).size,16);
  for(const city of cities)assert.ok(existsSync(new URL("../public/images/cities/"+city.toLowerCase()+".jpg",import.meta.url)),city);
  assert.match(source,/href=\{visualPartnerHref\(/);
  assert.doesNotMatch(source,/fetch\(|<iframe|<script|https?:\/\//);
});
test("Pass cards use each approved pass identifier, no arbitrary destination",()=>{
  assert.match(source,/href=\{railPassHandoffHref\(pass.id\)\}/);
  assert.equal(railPasses.length,4);
  for(const pass of railPasses)assert.equal(railPassHandoffHref(pass.id),"/go/transport/reserve?pass="+pass.id);
});
