import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {nearbyTravelCity,sameTravelCity,countryFallbackAllowed} from "../src/lib/mobile/nearby-travel-area.ts";

test("only an exact verified metro mapping in the selected country is used",()=>{
 assert.equal(nearbyTravelCity({country:"IN",city:"Bhatpāra"}),"Kolkata");
 assert.equal(nearbyTravelCity({country:"IN",city:"Bhatpara"}),"Kolkata");
 assert.equal(nearbyTravelCity({country:"BD",city:"Bhatpara"}),null);
 assert.equal(nearbyTravelCity({country:"IN",city:"Mumbai"}),null);
 assert.equal(sameTravelCity("Calcutta","Kolkata"),true);
 assert.equal(sameTravelCity("Mumbai","Bhatpara"),false);
 assert.equal(sameTravelCity(undefined,"Kolkata"),false);
});
test("country inventory is last and only shown after usable exact checks",()=>{
 for(const input of [{checked:false,local:0,metro:0},{checked:true,local:1,metro:0},{checked:true,local:0,metro:1}]) assert.equal(countryFallbackAllowed(input),false);
 assert.equal(countryFallbackAllowed({checked:true,local:0,metro:0}),true);
});
test("app passes detected location and labels metro and country as separate scopes",()=>{
 const app=readFileSync("src/components/mobile/AppHotelDiscovery.tsx","utf8");
 const cards=readFileSync("src/components/hotel/NearbyHotelDiscovery.tsx","utf8");
 assert.match(app,/initialArea=\{area\?\.country\?/);
 assert.match(app,/Approximate location from your connection/);
 assert.match(cards,/Stays in nearby \{nearbyCity\}/);
 assert.match(cards,/country-wide/);
 assert.match(cards,/countryFallbackAllowed\(\{checked/);
});
