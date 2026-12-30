import test from "node:test";
import assert from "node:assert/strict";
import {cachedPublicCatalogue,productionCatalogueCache} from "../src/lib/travel/public-catalogue-cache.ts";

const fixture=(city)=>({items:[{city,records:12}],total:1,page:1,pageSize:48});
const valid=(value)=>!!value&&Array.isArray(value.items)&&typeof value.total==="number";
const source="https://travel-fixture.supabase.co";
function edge(){
 const entries=new Map();
 return {entries,async match(key){return entries.get(key.url)?.clone()},async put(key,response){entries.set(key.url,response.clone())}};
}
test("100 sequential identical public count requests share one completed read",async()=>{
 const cache=edge();let calls=0;
 for(let i=0;i<100;i++){
  const result=await cachedPublicCatalogue("cities",source,[null,"Mumbai",1,48],86400,
   async()=>{calls++;return fixture("Mumbai")},valid,{cache,now:()=>1000});
  assert.deepEqual(result,fixture("Mumbai"));
 }
 assert.equal(calls,1);
 assert.equal(cache.entries.size,1);
 assert.doesNotMatch([...cache.entries.keys()][0],/Mumbai|supabase/);
});
test("filter, pagination, database and data kind cannot collide",async()=>{
 const cache=edge();let calls=0;
 const read=async()=>{calls++;return fixture("Mumbai")};
 for(const [kind,host,filters] of [
  ["cities",source,["IN","Mumbai",1,48]],["cities",source,["IN","Mumbai",2,48]],
  ["cities",source,["US","Mumbai",1,48]],["cities",source,["IN","Thane",1,48]],
  ["cities","https://another-fixture.supabase.co",["IN","Mumbai",1,48]],
  ["places",source,["IN","Mumbai",1,48]],["progress",source,[]],
 ])await cachedPublicCatalogue(kind,host,filters,86400,read,valid,{cache,now:()=>1000});
 assert.equal(calls,7);
 assert.equal(cache.entries.size,7);
});
test("expiry refreshes a genuine snapshot, errors and malformed/oversize results never populate cache",async()=>{
 const cache=edge();let calls=0,now=1000;
 const read=()=>cachedPublicCatalogue("cities",source,[],10,async()=>{calls++;return fixture("Mumbai")},valid,{cache,now:()=>now});
 await read();now=10999;await read();assert.equal(calls,1);
 now=11000;await read();assert.equal(calls,2);
 const opts={cache,now:()=>now};
 await assert.rejects(cachedPublicCatalogue("places",source,[],10,async()=>{throw Error("upstream")},valid,opts),/upstream/);
 await cachedPublicCatalogue("places",source,[],10,async()=>({garbage:true}),valid,opts);
 await cachedPublicCatalogue("places",source,[],10,async()=>({items:["x".repeat(130000)],total:1}),valid,opts);
 assert.equal(cache.entries.size,1);
});
test("cache failure leaves original read available; bypass for non-production",async()=>{
 let calls=0;
 const cache={async match(){throw Error("cache offline")},async put(){throw Error("cache offline")}};
 const read=async()=>{calls++;return fixture("Mumbai")};
 assert.deepEqual(await cachedPublicCatalogue("cities",source,[],10,read,valid,{cache}),fixture("Mumbai"));
 await cachedPublicCatalogue("cities",source,[],10,read,valid,{});
 assert.equal(calls,2);
 const old={...process.env};
 try{
  process.env.GTH_CLOUDFLARE_INGRESS="1";
  process.env.GTH_PUBLIC_LAUNCH_ENABLED="true";
  process.env.VERCEL_ENV="preview";
  assert.equal(productionCatalogueCache(),undefined);
 }finally{for(const key of ["GTH_CLOUDFLARE_INGRESS","GTH_PUBLIC_LAUNCH_ENABLED","VERCEL_ENV"]){
  if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];
 }}
});

test("real read functions preserve city filter, count, pagination, place cursor and progress; repeat lookups read DB once",async()=>{
 const {loadTenderTs}=await import("./helpers/tender-upgrade-loader.mjs");
 const regional=edge(),calls=[];
 const city={city:"Mumbai",country_code:"IN",country_name:"India",records:12,last_source_write:null};
 const place={source_id:"node/1",name:"Fixture museum",category:"museum",source_license:"ODbL-1.0",
  city:"Mumbai",country_code:"IN",country_name:"India",latitude:19,longitude:72,
  region_scope:"india",source_url:"https://www.openstreetmap.org/node/1"};
 const data={
  gth_osm_attraction_city_counts:{data:[city],count:1,error:null},
  gth_osm_attractions:{data:[place],error:null},
  gth_osm_attraction_country_counts:{data:[{country_code:"IN",country_name:"India",records:12,last_source_write:"2026-12-01"}],error:null},
  gth_osm_attraction_sync_runs:{data:[{run_id:"fixture",completed_at:"2026-12-01"}],error:null},
 };
 const client={from(table){
  const record={table,args:[]};calls.push(record);
  const chain={};
  for(const method of ["select","eq","ilike","order","limit","range","gt"])chain[method]=(...args)=>{record.args.push([method,...args]);return chain;};
  chain.abortSignal=async()=>data[table];return chain;
 }};
 const dependencies={
  "next/cache":{unstable_cache:fn=>fn},"server-only":{},
  "./osm-d1":{attractionsDatabase:()=>null},
  "@/lib/supabase/travel-public-config":{configuredTravelPublicDb:()=>({url:source,key:"fixture-anon"})},
  "@supabase/supabase-js":{createClient:()=>client},
  "./public-catalogue-cache":{
   cachedPublicCatalogue:(...args)=>cachedPublicCatalogue(...args.slice(0,6),{cache:regional,now:()=>1000}),
   isObject:v=>v!==null&&typeof v==="object"&&!Array.isArray(v),productionCatalogueCache:()=>regional,
  },
 };
 const globals={process:{env:{GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:"production",GTH_PUBLIC_LAUNCH_ENABLED:"true"}}};
 const mapped=loadTenderTs("src/lib/travel/mappedCities.ts",dependencies,globals);
 const osm=loadTenderTs("src/lib/travel/osmAttractions.ts",dependencies,globals);
 for(let i=0;i<5;i++){
  const cities=await mapped.listMappedCities({country:"IN",search:"Mumbai",page:2,pageSize:48});
  assert.equal(cities.items[0].city,"Mumbai");assert.equal(cities.total,1);assert.equal(cities.page,2);
  const places=await osm.listPlaces({country:"IN",city:"Mumbai",limit:8});
  assert.equal(places.items[0].source_id,"node/1");assert.equal(places.nextCursor,null);
  assert.equal((await osm.sourceProgress()).total,12);
 }
 assert.equal(calls.length,4);
 assert.ok(calls[0].args.some(arg=>arg.join("|")==="range|48|95"));
 assert.ok(calls[0].args.some(arg=>arg.join("|")==="ilike|city|%Mumbai%"));
 assert.ok(calls[1].args.some(arg=>arg.join("|")==="eq|is_public|true"));
 assert.ok(calls[1].args.some(arg=>arg.join("|")==="eq|is_community_directory|true"));
 await assert.rejects(mapped.listMappedCities({country:"INVALID"}),/Invalid/);
 await assert.rejects(osm.listPlaces({limit:99}),/Invalid/);
 assert.equal(calls.length,4);
});
