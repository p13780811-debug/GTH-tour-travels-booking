import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {load} from "./helpers/load-local-media.mjs";

const {restoreTrip,arrivalTransfer,flightHref,tourHref,stayHref}=load("src/components/home/trip.ts");
const {findHotelDestination}=load("src/lib/travel/hotel-reviewed-destinations.ts");
const day=n=>new Date(Date.now()+86400000*n).toISOString().slice(0,10);
const base={city:"Kolkata",country:"IN",airport:"CCU",checkin:day(3),checkout:day(6),adults:"2",rooms:"1",currency:"GBP"};
const raw=patch=>new URLSearchParams({...base,...patch}).toString();
test("shared and stored trips are reconstructed from exact public fields",()=>{
 assert.deepEqual({...restoreTrip(raw({name:"discard",email:"discard",token:"discard"}))},base);
 for(const patch of [{city:"Darjeeling"},{country:"GB"},{airport:"BOM"},{currency:"XYZ"},{checkin:"2027-02-30"},{checkin:day(-1)},{checkout:day(2)},{rooms:"3"},{adults:"2.1"}]){
   assert.equal(restoreTrip(raw(patch)),null);
 }
 for(const bad of [null,"",raw()+"&airport=CCU",raw()+"x".repeat(1024)])assert.equal(restoreTrip(bad),null);
});
test("arrival guides use exact airports, no invented origin or inferred flight date",()=>{
 for(const [city,country,airport] of [["Kolkata","IN","CCU"],["Mumbai","IN","BOM"],["Dubai","AE","DXB"]]){
  const t=restoreTrip(raw({city,country,airport}));
  const href=new URL(arrivalTransfer(t),"https://example.test");
  assert.equal(href.pathname,"/transport/book/kiwitaxi");
  for(const [key,value] of Object.entries({from:airport,to:city+", "+country,people:"2",date:base.checkin,currency:"GBP"}))assert.equal(href.searchParams.get(key),value);
  assert.ok(stayHref(t).includes("city="+city));
  assert.ok(tourHref(city,t.currency).includes("city="+city));
  const route=new URL(flightHref(airport,"",t),"https://example.test");
  assert.equal(route.searchParams.get("destination"),airport);
  assert.ok(!route.searchParams.has("origin")&&!route.searchParams.has("departDate"));
 }
 assert.equal(flightHref("CCU","CCU"),null);
 assert.equal(flightHref("XXX"),null);
 assert.equal(arrivalTransfer({...base,adults:"10"}),null);
});
test("four guide rails keep six distinct local image files, each with an exact stay destination",()=>{
 const rows=JSON.parse(readFileSync("src/components/home/homepage-visual-library.json","utf8"));
 const hashes=new Set();
 for(const id of ["india","beach","mountains","island"]){
  const {cards}=rows.find(row=>row.id===id);
  assert.equal(new Set(cards.map(c=>c.city)).size,6);
  for(const card of cards){
   assert.equal(findHotelDestination(card.city,card.country)?.[0],card.city);
   assert.match(card.href,/^(?:\/destinations\/|#guide-)/);
   hashes.add(createHash("sha256").update(readFileSync("public"+card.exactEditorial)).digest("hex"));
  }
 }
 assert.equal(hashes.size,24);
 assert.equal(findHotelDestination("Darjeeling","IN")[2],"ChIJuwH1TGUu5DkRKnDUeVlVdUE");
 assert.equal(findHotelDestination("Port Blair","IN"),undefined);
 assert.equal(findHotelDestination("London","CA"),undefined);
});
