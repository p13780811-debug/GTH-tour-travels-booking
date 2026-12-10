import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";
const m=load("src/lib/destinations/visual-media.ts",{"./service-visuals":load("src/lib/destinations/service-visuals.ts")});
const read=p=>readFileSync(p,"utf8");
test("supplier cards have six distinct, bundled 16:9 editorial illustrations",()=>{
 const keys=["flight-aviasales","flight-12go","flight-nuitee","experience-wegotrip","experience-getyourguide","experience-klook"];
 const paths=keys.map(m.destinationServicePhoto);assert.equal(new Set(paths).size,6);
 const hashes=paths.map(path=>{const data=read("public"+path);assert.match(data,/width="960" height="540" viewBox="0 0 960 540"/);assert.equal(m.isIllustrativeVisual(path),true);return createHash("sha256").update(data).digest("hex")});assert.equal(new Set(hashes).size,6);
 const hub=read("src/components/destination/CitySpineHub.tsx");assert.match(hub,/media=\{"flight-"\+item.provider\}/);assert.match(hub,/media=\{"experience-"\+id\}/);assert.match(hub,/aspect-\[16\/9\]/);
});
test("missing or repeated supplier photos have fifteen distinct bundled labelled alternatives",()=>{
 const paths=["hotels","tours","activities","attractions","stadiums"].flatMap(section=>[0,1,2].map(i=>m.destinationPickFallback("destination-"+section,i)));
 assert.equal(new Set(paths).size,15);for(const path of paths){assert.ok(existsSync("public"+path));assert.equal(m.isIllustrativeVisual(path),true);}
 const seen=new Set();assert.equal(m.distinctPickImage("https://example.com/a.jpg?w=100",seen),"https://example.com/a.jpg?w=100");assert.equal(m.distinctPickImage("https://example.com/a.jpg?w=200",seen),null);assert.equal(m.distinctPickImage("/images/cities/not-a-real-file.jpg",seen),null);assert.equal(m.distinctPickImage("javascript:alert(1)",seen),null);
 assert.equal(m.destinationVisual("unknown","IN","/images/cities/not-a-real-file.jpg"),m.regionVisual("IN"));
});
test("destination service rail avoids duplicate category art and retains real assets",()=>{
 const keys=["hotels","packages","flights","tours","activities","attractions","transfers","cars","bus","train","guides","blog","properties","post-property","tenders","tender-assistant","tickets","stadiums","list-hotel"];
 const paths=keys.map(m.destinationServicePhoto);assert.equal(new Set(paths).size,keys.length);for(const path of paths)assert.ok(existsSync("public"+path),path);
 for(const path of ["src/components/destination/DestinationCard.tsx","src/components/destination/DestinationEcosystem.tsx","src/components/destination/DestinationSupplierPicks.tsx","src/components/destination/DestinationExplorerResults.tsx"])assert.match(read(path),/aspect-\[16\/9\]/);
});

test("directory fallback composition depends on destination identity and retains exact local photography",()=>{
 const source=read("src/components/destination/DestinationDirectoryVisual.tsx");assert.match(source,/seedFor\(identity\)/);assert.match(source,/if\(!isIllustrativeVisual\(visual\)\)return <Image/);assert.doesNotMatch(source,/fetch\(|Math\.random|dangerouslySetInnerHTML/);
 for(const path of ["src/components/destination/DestinationCard.tsx","src/components/destination/DestinationExplorerResults.tsx"])assert.match(read(path),/<DestinationDirectoryVisual visual=\{visual\} identity=/);
 const seen=new Set();assert.equal(m.distinctPickImage("/images/hotels/agra-1.jpg",seen),"/images/hotels/agra-1.jpg");assert.equal(m.distinctPickImage("/images/hotels/not-a-file.jpg",seen),null);
});
