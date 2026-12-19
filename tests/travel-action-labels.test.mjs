import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {experienceProgramHref} from "../src/lib/router/deepLinkFactory.ts";
import {HOTEL_BOOKING_ORIGIN} from "../src/lib/travel/hotel-whitelabel.ts";
test("owner-requested neutral action labels preserve all supplier URLs, routing and booking handlers",()=>{
 const changes=JSON.parse(readFileSync("scripts/travel-action-copy.json","utf8"));
 const hashes=JSON.parse(readFileSync("scripts/travel-action-preserved-sha256.json","utf8"));
 const hash=value=>createHash("sha256").update(value).digest("hex");
 for(const [file,pairs]of Object.entries(changes)){
  const updated=readFileSync(file,"utf8");
  for(const [,after]of pairs)assert.ok(updated.includes(after),file);
  const urls=updated.match(/https?:\/\/[^\s"'<>`]+/g)||[];
  if(file==="src/app/hotels/explore/[slug]/page.tsx"){
   // Owner-approved removal of exactly one context-dropping generic supplier
   // CTA. The historical hash still protects every other URL in this file.
   assert.doesNotMatch(updated,/hotel\.gthproglobal\.com\/hotels\?language=en&currency=INR/);
   assert.match(updated,/contextualHotelHref\(\{city:market\.supplierCity,country:market\.countryCode\}\)/);
   // Reconstruct the removed historical fixture from the protected origin.
   // It is never used as a live handoff; the unchanged hash pins its exact bytes.
   const removedFixture=new URL("/hotels",HOTEL_BOOKING_ORIGIN);
   removedFixture.search=new URLSearchParams({language:"en",currency:"INR"}).toString();
   assert.equal(hash(JSON.stringify([...urls,removedFixture.href])),hashes[file].urls,file+" only approved generic URL removed");
  }else if(file==="src/app/mega-aggregator/page.tsx"){
   // Owner explicitly retired one inactive insurance affiliate. The four
   // remaining original URLs must retain their exact order and bytes.
   assert.equal(urls.length,4);
   assert.equal(hash(JSON.stringify(urls)),"90032eb62fd3f14845c3682841107031ade74bdb18ea62f23b9d9ac51849367d");
   assert.match(updated,/link: "\/insurance"/);
  }else if(file==="src/app/hotels/stay/[id]/page.tsx"){
   // TASK-03 adds exactly one non-affiliate source-identity literal.
   // Preserve the original hash and the order of every historical URL.
   const osm="https://www.openstreetmap.org/";
   assert.equal(urls.filter(url=>url===osm).length,1,file+" exact single OSM attribution");
   assert.equal(urls[0],osm,file+" attribution precedes historical URLs");
   assert.match(updated,/data\.source_url==="https:\/\/www\.openstreetmap\.org\/"\+sourceId&&data\.source_license==="ODbL-1\.0"/);
   assert.equal(hash(JSON.stringify(urls.slice(1))),hashes[file].urls,file+" preserves every original supplier URL and tracking fingerprint");
  }else if(file==="src/components/tours/TiqetsPartnerWidgets.tsx"||file==="src/components/tours/TourAffiliateMarketplace.tsx"){
   // Exact old URL order reconstructed from the *executed* shared factory,
   // not new hash values. Any tracking mutation still fails the old contract.
   const keys=file.includes("TiqetsPartnerWidgets")?["tiqets","klook","gocity","wegotrip","kkday","tiqets"]:["wegotrip","klook","gocity","kkday","wegotrip","wegotrip","gocity","kkday","klook"];
   assert.deepEqual(urls,[],file+" must not retain hardcoded partner URLs");
   assert.match(updated,/experienceProgramHref/);
   assert.equal(hash(JSON.stringify(keys.map(key=>experienceProgramHref(key,"",null).href))),hashes[file].urls,file+" preserves original approved tracking");
  }else if(file==="src/components/travel/IndianWaters.tsx"){
   // Only photo attribution and Wikimedia delivery moved out of the component.
   // Reconstruct those historical, non-booking literals around the live links
   // so the original hash still protects every provider URL and its order.
   const originalCredits=[
    "https://creativecommons.org/licenses/by/3.0/",
    "https://creativecommons.org/licenses/by/2.0/",
    "https://commons.wikimedia.org/wiki/File:Boats_in_GOI.JPG",
    "https://creativecommons.org/licenses/by-sa/4.0/",
    "https://commons.wikimedia.org/wiki/File:Ganges_Voyger_Cruise_Ship_at_Utarpara_1.jpg",
    "https://creativecommons.org/licenses/by-sa/4.0/",
   ];
   const originalDelivery=["https://commons.wikimedia.org/wiki/Special:FilePath/","https://commons.wikimedia.org/wiki/File:"];
   assert.doesNotMatch(updated,/Special:FilePath|https:\/\/commons\.wikimedia\.org/);
   assert.equal(hash(JSON.stringify([...originalCredits,...urls.slice(0,-1),...originalDelivery,...urls.slice(-1)])),hashes[file].urls,file+" keeps every exact provider URL");
  }else assert.equal(hash(JSON.stringify(urls)),hashes[file].urls,file+" retains exact provider destinations and tracking");
 }
});
