import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";
const country=load("src/lib/destinations/country.ts");
const detail=load("src/app/destinations/[slug]/destination-detail-snapshot.ts",{"../../../lib/destinations/country":country},{TextDecoder});
const offline=load("src/app/destinations/[slug]/destination-offline-catalogue.ts",{"../../../lib/destinations/country":country,"./destination-detail-snapshot":detail,"../../../lib/destinations/offline-catalogue-manifest.json":{version:1,count:0,generatedAt:0,shards:{}}},{crypto:webcrypto,TextDecoder,fetch});
const now=1800000000000;
const row={id:"abcdef12-3456-7890-abcd-ef1234567890",slug:"london-gb",name:"London",country:"United Kingdom",country_code:"GB",description:"Public city",is_active:true,media_rights_verified:true,source_name:"Public source",source_url:"https://example.com",seo_title:null,seo_description:null};
async function fixture(rows=[row]){
 const groups=new Map(),files=new Map(),manifest={version:1,generatedAt:now-1000,count:rows.length,shards:{}};
 for(const row of rows){const b=await offline.catalogueBucket(row.slug);groups.set(b,[...(groups.get(b)||[]),row]);}
 for(const [bucket,items] of groups){
  const body=new TextEncoder().encode(JSON.stringify(items)),sha256=await offline.sha256Hex(body);
  files.set("https://www.gthproglobal.com"+offline.OFFLINE_ASSET_PREFIX+sha256+".json",body);
  manifest.shards[bucket]={sha256,bytes:body.length,count:items.length};
 }
 let calls=0;
 const fetcher=async(url,opts)=>{calls++;assert.equal(opts.redirect,"error");assert.equal(opts.cache,"no-store");assert.equal(opts.headers.accept,"application/json");const body=files.get(url);return body?new Response(body,{headers:{"content-type":"application/json"}}):new Response("",{status:404});};
 return {manifest,files,fetcher,calls:()=>calls};
}
test("cold region can recover an exact public city using only reviewed static assets",async()=>{
 const f=await fixture();
 const result=await offline.readOfflineDestination("london","United Kingdom",f.manifest,f.fetcher,now,1);
 assert.equal(result.status,"found");assert.equal(result.row.id,row.id);assert.equal(result.snapshotAt,f.manifest.generatedAt);
 assert.equal(f.calls(),1);
 for(const [slug,scope] of [["london","Canada"],["london",""],["paris","France"]])assert.equal(await offline.readOfflineDestination(slug,scope,f.manifest,f.fetcher,now,1),null);
});
test("exact match wins over suffixed row and ambiguity never resolves arbitrarily",async()=>{
 const direct={...row,id:"bbcdef12-3456-7890-abcd-ef1234567890",slug:"london"};
 const f=await fixture([row,direct]);
 const result=await offline.readOfflineDestination("london","United Kingdom",f.manifest,f.fetcher,now,1);
 assert.equal(result.row.id,direct.id);
 const ambiguous=await fixture([direct,{...direct,id:row.id}]);
 assert.equal(await offline.readOfflineDestination("london","United Kingdom",ambiguous.manifest,ambiguous.fetcher,now,1),null);
});
test("incomplete, expired and tampered snapshots cannot serve data",async()=>{
 const f=await fixture();
 assert.equal(await offline.readOfflineDestination("london","United Kingdom",f.manifest,f.fetcher,now,38000),null);
 assert.equal(await offline.readOfflineDestination("london","United Kingdom",f.manifest,f.fetcher,now+offline.OFFLINE_MAX_AGE,1),null);
 assert.equal(f.calls(),0);
 for(const key of f.files.keys())f.files.set(key,new TextEncoder().encode("[]"));
 assert.equal(await offline.readOfflineDestination("london","United Kingdom",f.manifest,f.fetcher,now,1),null);
});
test("live missing/ambiguous results and auth/quota errors cannot invoke offline fallback",async()=>{
 const f=await fixture();const fallback=()=>offline.readOfflineDestination("london","United Kingdom",f.manifest,f.fetcher,now,1);
 for(const status of ["missing","ambiguous"])assert.equal((await offline.recoverOfflineDestination(async()=>({status}),fallback)).status,status);
 await assert.rejects(offline.recoverOfflineDestination(async()=>{throw Error("quota")},fallback),/quota/);
 assert.equal(f.calls(),0);
 const result=await offline.recoverOfflineDestination(async()=>{throw new detail.TransientDestinationRead()},fallback);
 assert.equal(result.row.id,row.id);
});
