import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";
const file="public/images/destinations/attribution.json";
const manifest=JSON.parse(readFileSync(file,"utf8"));
const m=load("src/lib/media/destinationPhotoPool.ts",{"../../../public/images/destinations/attribution.json":{default:manifest}});
function row(slug,city,countryCode,letter){
 const sha256=letter.repeat(64);
 return {slug,city,countryCode,file:countryCode.toLowerCase()+"/"+slug+"/"+sha256+".webp",sha256,bytes:100,width:960,height:540,
 source:"Wikimedia Commons",sourcePage:"https://commons.wikimedia.org/wiki/File:"+slug+"-"+letter+".jpg",author:"Fixture author",license:"CC BY 4.0",licenseUrl:"https://creativecommons.org/licenses/by/4.0/",subject:city,modifications:"Resized and cropped",reviewStatus:"approved",reviewedAt:"2026-12-04T00:00:00Z",reviewedBy:"Fixture reviewer",reviewNote:"Fixture only"};
}
test("strict country, city, slug, ambiguity, rights and duplicate checks",()=>{
 const a=row("brisbane-au","Brisbane","AU","a"),b=row("brisbane-au","Brisbane","AU","b"),c=row("segovia-es","Segovia","ES","c"),d=row("brisbane-us","Brisbane","US","d");
 const index=m.buildDestinationPhotoIndex([a,b,c,d,{...c,slug:"wrong",file:"es/wrong/"+c.sha256+".webp"},{...row("bad","Bad","GB","e"),reviewStatus:"candidate"},{...row("bad","Bad","GB","f"),license:"CC BY-NC 4.0"}]);
 assert.equal(index.pool({countryCode:"AU",slug:"brisbane-au",city:"Brisbane"}).length,2);
 assert.equal(index.pool({countryCode:"US",slug:"brisbane-au",city:"Brisbane"}).length,0);
 assert.equal(index.pool({countryCode:"AU",slug:"brisbane-au",city:"London"}).length,0);
 assert.equal(index.pool({countryCode:"AU",slug:"brisbane",city:"Brisbane"}).length,0);
 assert.equal(index.pool({countryCode:"ES",slug:"wrong",city:"Segovia"}).length,0);
 assert.equal(index.pool({countryCode:"GB",city:"Bad"}).length,0);
 assert.equal(index.pool({countryCode:"AU",city:"Brisbane"}).length,2);
 const ambiguous=m.buildDestinationPhotoIndex([a,row("other-brisbane","Brisbane","AU","e")]);
 assert.equal(ambiguous.pool({countryCode:"AU",city:"Brisbane"}).length,0);
});
test("reviewed stored assets have unique original and exact byte hashes",()=>{
 const index=m.buildDestinationPhotoIndex(manifest.assets);
 assert.equal(index.byPath.size,manifest.assets.length,"invalid or duplicate publication");
 for(const photo of manifest.assets){
  assert.ok(m.validDestinationPhoto(photo));
  const data=readFileSync("public"+m.destinationPhotoPath(photo));
  assert.equal(data.length,photo.bytes);
  assert.equal(data.subarray(0,4).toString(),"RIFF");assert.equal(data.subarray(8,12).toString(),"WEBP");
  assert.equal(createHash("sha256").update(data).digest("hex"),photo.sha256);
 }
 console.log("Approved destination assets:",manifest.assets.length);
});

test("ten distinct photos rotate per page; exhausted or wrong identity is text-only",()=>{
 const rows=Array.from("0123456789",letter=>row("brisbane-au","Brisbane","AU",letter));
 const pool=load("src/lib/media/destinationPhotoPool.ts",{"../../../public/images/destinations/attribution.json":{default:{assets:rows}}});
 const factory=load("src/lib/media/mediaFactory.ts",{"./mediaRegistry":{
  knownLocalAsset:p=>!!pool.destinationPhotoAtPath(p),staticAssetIdentity:p=>pool.destinationPhotoAtPath(p)?.sha256??null,licensedPhotoPool:()=>[]
 }});
 const session=factory.createMediaResolverSession();
 const place={countryCode:"AU",slug:"brisbane-au",city:"Brisbane"};
 const selected=Array.from({length:10},(_,i)=>pool.claimDestinationPhoto(session,"slot:"+i,place));
 assert.equal(new Set(selected.map(x=>x.sha256)).size,10);
 assert.equal(pool.claimDestinationPhoto(session,"slot:10",place),null);
 assert.equal(pool.claimDestinationPhoto(session,"wrong",{...place,countryCode:"GB"}),null);
 assert.equal(pool.claimDestinationPhoto(session,"slot:0",place).sha256,selected[0].sha256);
});

test("four featured Guides cities each have an approved, distinct exact location image",()=>{
 const manifestRows=[
  {countryCode:"AU",slug:"brisbane-au",city:"Brisbane"},
  {countryCode:"GB",slug:"london-gb",city:"London"},
  {countryCode:"ES",slug:"barcelona-es",city:"Barcelona"},
  {countryCode:"ES",slug:"segovia-es",city:"Segovia"},
 ];
 const chosen=manifestRows.map(place=>m.destinationPhotoPool(place)[0]);
 assert.ok(chosen.every(Boolean),"each advertised Guides city must have reviewed media");
 assert.equal(new Set(chosen.map(photo=>photo.sha256)).size,4);
 assert.equal(new Set(chosen.map(photo=>photo.sourcePage)).size,4);
 const page=readFileSync("src/app/guides/page.tsx","utf8");
 for(const place of manifestRows)assert.ok(page.includes('slug:"'+place.slug+'"'),place.city);
 assert.match(page,/claimDestinationPhoto\(mediaSession,"guide-featured:"\+place.slug,place\)/);
 assert.match(page,/MappedCityDiscovery cities=\{mapped\}/);
});
