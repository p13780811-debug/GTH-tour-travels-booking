import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {destinationSupplierIdentity,matchesDestinationSupplierCity} from "../src/lib/tours/destination-supplier-identity.ts";
const nyc={id:5128581,slug:"new-york-city",name:"New York City",country:"United States"};
test("reviewed New York alias resolves to WeGoTrip's genuine city identity",()=>{
 for(const name of ["New York","New York City"," NEW YORK "]) {
  const identity=destinationSupplierIdentity(name,"United States");
  assert.equal(identity.city,"New York City");
  assert.equal(matchesDestinationSupplierCity(identity,nyc),true);
  for(const wrong of [{...nyc,country:"United Kingdom"},{...nyc,id:5128582},{...nyc,slug:"new-york-state"},{...nyc,name:"York"}])
   assert.equal(matchesDestinationSupplierCity(identity,wrong),false);
 }
 assert.equal(matchesDestinationSupplierCity(destinationSupplierIdentity("New York","United States of America"),nyc),true);
});
test("never broadens country or fuzzy-matches another city",()=>{
 for(const country of [null,"India","UK","United Kingdom"]) {
  const lookup=destinationSupplierIdentity("New York",country);
  assert.equal(lookup.city,"New York");
  assert.equal(matchesDestinationSupplierCity(lookup,nyc),false);
 }
 for(const alias of ["Newark","New York State","York"])assert.equal(matchesDestinationSupplierCity(destinationSupplierIdentity(alias,"United States"),nyc),false);
 assert.equal(matchesDestinationSupplierCity(destinationSupplierIdentity("Tokyo","Japan"),{id:1,slug:"tokyo",name:"Tokyo",country:"Japan"}),true);
});
test("destination display preserves supplier cards but never adds illustrative filler",()=>{
 const src=readFileSync(new URL("../src/components/destination/DestinationSupplierPicks.tsx",import.meta.url),"utf8");
 assert.match(src,/getSupplierAttractions\(supplierIdentity.city,supplierIdentity.country\)/);
 assert.match(src,/parseTourFilters\(\{ city:supplierIdentity.city/);
 assert.match(src,/matchesDestinationSupplierCity\(supplierIdentity,value\?\.city\)/);
 assert.match(src,/photo&&<div/);
 assert.doesNotMatch(src,/destinationPickFallback|<DiscoveryCardPhoto source=\{null\}/);
});
