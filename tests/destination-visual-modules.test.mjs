import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {selectSightCards,experienceRegion} from "../src/lib/travel/destination-visual-policy.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
for(const [city,country,code] of [["Bangkok","Thailand","TH"],["Kolkata","India","IN"],["Nuremberg","Germany","DE"]]){
 test(city+" rejects wrong city, broken and repeated photos",()=>{
  const row={id:"1",title:"Fixture sight",city,country,image:"fixture-a",category:"Sightseeing"};
  const result=selectSightCards([row,{...row,id:"2",title:"Duplicate"},{...row,id:"3",image:"broken"},{...row,id:"4",image:"fixture-b",city:"Other"}],city,country,new Set(["fixture-a","fixture-b"]));
  assert.deepEqual(result,[row]);assert.equal(experienceRegion(code),code==="DE"?"global":"asia");
 });
}
test("visual partner routes use existing attribution and no retired partner",()=>{
 const config=read("src/lib/travel/partner-banners.ts");
 assert.doesNotMatch(config,/ekta/i);
 assert.match(config,/visualPartnerHref/);
 const route=read("src/app/api/travel/visual-partner/route.ts");
 assert.match(route,/trackKlookDestination/);assert.match(route,/GETYOURGUIDE_PARTNER_ID/);
 assert.match(read("src/components/flights/FlightArrivalMarketplace.tsx"),/<FlightAirportHotels[^>]+\/>/);
});
