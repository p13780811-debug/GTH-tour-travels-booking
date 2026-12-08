import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("transport route entries share client-only boundaries instead of eager supplier imports",()=>{
 const entry=read("src/components/travel/TransportClientSurfaces.tsx");
 assert.match(entry,/^"use client";/);
 for(const name of ["TransferProviderWidgets","TravelpayoutsCarWidget","KiwiFlightResults","FlagshipTransportConsole","TransportJourneyFields"]){
  assert.match(entry,new RegExp("export const "+name+" = dynamic\\(\\(\\) => import\\([^\\n]+\\), \\{\\s*ssr: false"));
 }
 for(const path of ["src/app/transport/page.tsx","src/app/cars/page.tsx","src/app/transfers/page.tsx","src/app/flights/page.tsx","src/app/app/flights/page.tsx","src/components/travel/FlagshipTransportPage.tsx"]){
  const source=read(path);
  assert.match(source,/from "[^"]*TransportClientSurfaces"/);
  assert.doesNotMatch(source,/import (?:TransferProviderWidgets|TravelpayoutsCarWidget|KiwiFlightResults|FlagshipTransportConsole|TransportJourneyFields) from/);
 }
 assert.match(entry,/id="journey-search"/);
 assert.match(entry,/id="transfer-provider-heading"/);
 assert.match(entry,/id="car-rental-offers"/);
});

test("optional rail panels stay browser-loaded while exact station selection remains intact",()=>{
 const source=read("src/components/travel/FlagshipTransportConsole.tsx");
 for(const name of ["TransportComparison","RailBookingOptions","InternationalRailSearch"]){
  assert.ok(source.includes('const '+name+'=dynamic(()=>import("./'+name+'"),{ssr:false});'));
 }
 assert.match(source,/RailStationInput name="from"/);
 assert.match(source,/RailStationInput name="to"/);
});
