import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("connected train bus and car pages use one navigation and existing design tokens",()=>{
 const page=read("src/components/travel/FlagshipTransportPage.tsx"),cars=read("src/app/cars/page.tsx"),nav=read("src/components/travel/GroundTravelNav.tsx");
 assert.match(page,/<GroundTravelNav\/>/);assert.match(cars,/<GroundTravelNav\/>/);
 for(const path of ["/train","/bus","/cars","/flights","/hotels"])assert.ok(nav.includes('"'+path+'"'));
 assert.match(read("src/app/bus/page.tsx"),/<FlagshipTransportPage mode="bus"\s*\/>/);
 assert.match(page,/enableComparison=mode==="bus"/);
});
test("international rail has separate city search without replacing exact Indian station handling",()=>{
 const console=read("src/components/travel/FlagshipTransportConsole.tsx"),rail=read("src/components/travel/InternationalRailSearch.tsx");
 assert.match(console,/India · exact stations/);assert.match(console,/Worldwide rail/);assert.match(console,/RailStationInput name="from"/);
 assert.match(rail,/action="\/go\/transport\/reserve" method="GET"/);assert.match(rail,/name="mode" value="train"/);
 assert.match(rail,/name="date"/);assert.match(rail,/name="people"/);assert.match(rail,/option":undefined/);
});
test("city suggestions reuse the existing endpoint and permit smaller towns, car search prioritizes existing affiliate widgets",()=>{
 const city=read("src/components/travel/GroundCityInput.tsx"),console=read("src/components/travel/FlagshipTransportConsole.tsx"),cars=read("src/app/cars/page.tsx");
 assert.match(city,/\/api\/marketplace\/places\?/);assert.match(city,/AbortController/);assert.match(city,/list=\{id\}/);assert.match(console,/Use city-to-city search/);
 assert.ok(cars.indexOf("<TravelpayoutsCarWidget />")<cars.indexOf("<CarRentalPlanner />"));
});
