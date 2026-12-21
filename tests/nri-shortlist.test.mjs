import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {estimateNriCost,nriCostPaise} from "../src/app/real-estate/nri-shortlist/nri-cost.ts";
test("NRI estimate uses exact paise and counts costs left unknown", () => {
  assert.deepEqual(estimateNriCost(["8000000.01","500000","0",""," "]), {totalPaise:850000001,omitted:2});
  assert.deepEqual(estimateNriCost(["1.01","0.09","0","0","0"]), {totalPaise:110,omitted:0});
});
test("NRI estimate rejects missing price, negatives and non-amount formats", () => {
  for (const value of ["1e9","-2","1,200","1.001","Infinity","10000000000"]) assert.equal(nriCostPaise(value),null);
  assert.equal(estimateNriCost(["0","10"]),null);
  assert.equal(estimateNriCost(["10","-1"]),null);
});
test("NRI route stays on official reader and existing private enquiry path", () => {
  const route = readFileSync(new URL("../src/app/real-estate/nri-shortlist/page.tsx",import.meta.url),"utf8");
  assert.match(route,/district:"Thane"/); assert.match(route,/readRegistryRecords/);
  assert.match(route,/RegistryTable rows=\{rows\}/); assert.doesNotMatch(route,/topic:"property_research"/);
  assert.doesNotMatch(route,/\.insert\(|\.upsert\(|\/api\/real-estate\/search/);
});
