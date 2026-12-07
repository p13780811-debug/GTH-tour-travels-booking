import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {duplicatePhotos,featuredPlaces,inspectDirectory,inspectFeatured,inspectGuides,originalKeys,reviewedAssets} from "../scripts/task08-live-media.mjs";

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8")).assets;
const byPath=reviewedAssets(read("../public/images/destinations/attribution.json"),read("../src/lib/media/location-assets.json"));
const pick=(city,pathPrefix,country)=>[...byPath.values()].find(p=>p.city===city&&p.path.startsWith(pathPrefix)&&(!country||p.country===country));
const card=(p,country,slug=p.slug)=>({
 title:p.city,href:"/destinations/"+slug+"?country="+encodeURIComponent(country),source:p.sourcePage,license:p.licenseUrl,
 images:[{src:p.path,alt:p.subject,loaded:true,width:p.width,height:p.height,source:p.sourcePage,title:p.city}],
 missing:false,visualFrame:true,
});
const featured=()=>[...featuredPlaces].map(([city,[slug,iso,country]])=>{
 const row=card(pick(city,"/images/locations/",iso),country,slug);
 return slug==="maldives"?{...row,href:"/maldives-elite-escape"}:row;
});

test("covered Featured contract matches every official city identity in the reviewed assets, never substitutes a photo",()=>{
 const rows=featured();
 assert.deepEqual(inspectFeatured(rows,byPath),[]);
 assert.deepEqual(duplicatePhotos(rows.flatMap(c=>c.images),byPath),[]);
 const paris=rows.find(x=>x.title==="Paris"),london=rows.find(x=>x.title==="London");
 paris.images=london.images;paris.source=london.source;paris.license=london.license;
 assert.match(inspectFeatured(rows,byPath).join(),/Featured photo not exactly reviewed: Paris/);
 assert.match(duplicatePhotos(rows.flatMap(c=>c.images),byPath).join(),/Repeated original/);
});

test("directory reports actual photo coverage separately from all 18 navigable A–Z records",()=>{
 const real=card(pick("Paris","/images/destinations/","FR"),"France");
 const plain=Array.from({length:17},(_,i)=>({title:"City "+i,href:"/destinations/city-"+i+"?country=France",images:[]}));
 const cards=[real,...plain];
 assert.deepEqual(inspectDirectory(cards,byPath),{failures:[],coverage:{pageRecords:18,visualCards:1,plainRows:17,fullPhotoCoverage:false}});
 assert.match(inspectDirectory([real,{...plain[0],visualFrame:true},...plain.slice(1)],byPath).failures.join(),/faux photo/);
 assert.match(inspectDirectory([{...real,href:real.href.replace("France","Canada")},...plain],byPath).failures.join(),/exact, loaded, reviewed/);
 assert.match(inspectDirectory([{...real,images:[{...real.images[0],loaded:false}]},...plain],byPath).failures.join(),/exact, loaded, reviewed/);
});

test("source page, local crop, transformed Commons URLs and optimized URLs cannot be repeated even for the same city",()=>{
 const p=pick("Paris","/images/destinations/","FR"),i=card(p,"France").images[0],suffix=p.sourcePage.split("File:")[1];
 const thumb="https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/"+suffix+"/640px-"+suffix+"?utm_source=probe";
 const localOptimized="/_next/image?url="+encodeURIComponent(i.src)+"&w=640&q=75";
 const remoteOptimized="/_next/image?url="+encodeURIComponent(thumb)+"&w=384&q=75";
 const keys=originalKeys({...i,source:"",src:remoteOptimized},byPath);
 assert.ok(keys.some(k=>originalKeys(i,byPath).includes(k)&&k.startsWith("commons:")));
 assert.match(duplicatePhotos([{...i,src:localOptimized},{...i,source:"",src:remoteOptimized}],byPath).join(),/Paris \/ Paris/);
 assert.doesNotMatch(duplicatePhotos([i,{...i,source:"",src:"https://upload.wikimedia.org/wikipedia/commons/a/ab/Distinct.jpg"}],byPath).join(),/Repeated original/);
});

test("strict Guides spot checks preserve Brisbane/London and Barcelona/Segovia independence",()=>{
 const cities=[["Brisbane","Australia"],["London","United Kingdom"],["Barcelona","Spain"],["Segovia","Spain"]];
 const rows=cities.map(([city,country])=>card(pick(city,"/images/destinations/"),country));
 assert.deepEqual(inspectGuides(rows,byPath),[]);
 assert.match(inspectGuides(rows.map(c=>c.title==="Brisbane"?{...rows[1],title:"Brisbane",href:c.href}:c),byPath).join(),/Brisbane has London identity/);
 assert.match(inspectGuides(rows.map(c=>c.title==="Segovia"?{...rows[2],title:"Segovia",href:c.href}:c),byPath).join(),/Segovia has Barcelona identity/);
});

test("licensed city media accepts verified country display aliases but never a neighboring ISO scope",()=>{
 const pairs=[
  [pick("‘Abasān al Kabīrah","/images/destinations/","PS"),"Palestine, State of","Syrian Arab Republic"],
  [pick("‘Afrīn","/images/destinations/","SY"),"Syrian Arab Republic","Palestine, State of"],
 ];
 for(const [asset,country,wrongCountry] of pairs){
  assert.ok(asset,"The specific credited city image must be in the photo pool");
  const plain=Array.from({length:17},(_,i)=>({title:"Scoped city "+i,href:"/destinations/checked-city-"+i+"?country=France",images:[]}));
  assert.deepEqual(inspectDirectory([card(asset,country),...plain],byPath).failures,[]);
  assert.match(inspectDirectory([card(asset,wrongCountry),...plain],byPath).failures.join(),/exact, loaded, reviewed/);
 }
});


test("Featured Maldives requires the canonical first-party country landing and exact Maldives image",()=>{
 const rows=featured();
 assert.deepEqual(inspectFeatured(rows,byPath),[]);
 const index=rows.findIndex(row=>row.title==="Maldives");
 for(const href of ["/maldives-elite-escape?country=India","/destinations/maldives?country=Maldives",new URL("/maldives-elite-escape","https://example.invalid").href]){
  const changed=rows.map((row,i)=>i===index?{...row,href}:row);
  assert.match(inspectFeatured(changed,byPath).join(),/Featured photo not exactly reviewed: Maldives/);
 }
});

test("browser capture includes the exact dedicated Maldives link without accepting other booking routes",()=>{
 const source=readFileSync(new URL("../scripts/task08-live-media.mjs",import.meta.url),"utf8");
 assert.ok(source.includes("c.querySelector('a[href^=\"/guides/\"],a[href^=\"/destinations/\"],a[href=\"/maldives-elite-escape\"]')"));
});

test("featured New York requires the verified current US city route and original licensed city image",()=>{
 const rows=featured();
 const ny=rows.find(row=>row.title==="New York");
 assert.equal(ny.href,"/destinations/new-york-city?country=United%20States");
 assert.deepEqual(inspectFeatured(rows,byPath),[]);
 for(const href of ["/destinations/new-york?country=United%20States","/destinations/new-york-city?country=Canada"]){
  assert.match(inspectFeatured(rows.map(row=>row===ny?{...row,href}:row),byPath).join(),/Featured photo not exactly reviewed: New York/);
 }
});
