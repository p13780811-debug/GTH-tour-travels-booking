import test from "node:test";
import assert from "node:assert/strict";
import {worldwideFlightHandoff} from "../src/lib/travel/worldwide-flight-handoff.ts";
const now=new Date("2026-12-01T00:00:00Z");
test("worldwide flight results encode selected IATA dates and passengers, including intercontinental routes",()=>{
 for(const [a,b] of [["BOM","JFK"],["JFK","LAX"],["LHR","CDG"],["SIN","BKK"],["SYD","AKL"]]){
  const url=new URL(worldwideFlightHandoff(a,b,"2026-12-18","2","12345",undefined,now));
  assert.equal(url.origin,"https://www.aviasales.com");
  assert.equal(url.pathname,"/search/"+a+"1812"+b+"2");
  assert.equal(url.searchParams.get("marker"),"12345");
 }
});
test("invalid inputs and missing tracking fail closed",()=>{
 for(const args of [["BOM","BOM","2026-12-18","2","12345"],["BOM","JFK","2026-02-30","2","12345"],["BOM","JFK","2026-12-18","0","12345"],["BOM","JFK","2026-12-18","2",undefined],["BOM","JFK","2026-12-18","2","bad"]])assert.equal(worldwideFlightHandoff(...args,undefined,now),null);
});
