import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const ID="edb636b8-1c11-4e70-b0aa-ff38d965c777";
function fixture({worker=false,environment="production",cacheFailure=false}={}){
 let tick=Date.now(),unavailable=false,budgetDenied=false,stale=false;const regional=new Map();let regionalReads=0,regionalWrites=0;const counts={search:0,detail:0,batch:0,stats:0,budget:0},options=[];
 const record={id:ID,deadline_at:new Date(tick+10000).toISOString(),title:"Original public notice"};
 const clock=class extends Date{static now(){return tick;}};
 const parser=loadTenderTs("src/lib/tender/catalog.ts",{"@supabase/supabase-js":{createClient:()=>{throw Error("No actual DB in unit fixture");}}});
 const success=()=>unavailable?{ok:false,status:503,error:"private provider detail"}:{ok:true,items:[{...record}],total:1,page:1,size:12};
 const raw={...parser,searchPublicTenders:async()=>{counts.search++;return success();},getPublicTender:async()=>{counts.detail++;return unavailable?success():{ok:true,item:{...record}};},getPublicTenderBatch:async()=>{counts.batch++;return success();},getTenderDiscoveryStats:async()=>{counts.stats++;return unavailable?null:{sectors:{works:1,goods:0,services:0,consultancy:0,other:0},closingSoon7:1,latestImportedAt:null};}};
 const next={unstable_cache(fn,key,opts){options.push(opts);const entries=new Map();return async(...args)=>{if(worker&&key[0]==="gth-tender-detail-v2")throw Error("Worker Next cache unavailable");const key=JSON.stringify(args),entry=entries.get(key);if(entry&&(stale||tick-entry.time<opts.revalidate*1000))return entry.value;const value=await fn(...args);entries.set(key,{value,time:tick});return value;};}};
 const shield=loadTenderTs("src/lib/supabase/public-read-shield.ts",{"server-only":{}},{Date:clock});
 const api=loadTenderTs("src/lib/tender/public-reader.ts",{"@/lib/supabase/public-read-shield":shield,"server-only":{},"next/cache":next,"./catalog":raw,"./read-budget":{reserveTenderRefresh:async()=>{counts.budget++;if(budgetDenied)throw {status:429};}}},{Date:clock,process:{env:worker?{GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:environment}:{}},caches:{default:{match:async key=>{regionalReads++;if(cacheFailure)throw Error("Cache unavailable");return regional.get(key.url)?.clone();},put:async(key,value)=>{regionalWrites++;if(cacheFailure)throw Error("Cache unavailable");regional.set(key.url,value.clone());}}},console:{warn(){}}});
 return {api,counts,options,record,regionalReads:()=>regionalReads,regionalWrites:()=>regionalWrites,advance:ms=>tick+=ms,fail:v=>unavailable=v,deny:v=>budgetDenied=v,serveStale:v=>stale=v};
}
const filters={q:"",country:"IN",sector:"",scope:"local",nearby:["NP","BD"],page:1};
test("warm public visits share normalized country/filter cache and do not spend new DB refresh budget",async()=>{
 const h=fixture();for(let i=0;i<100;i++)await h.api.searchCachedPublicTenders({...filters,q:i%2?" Road  Works ":"road works",nearby:i%2?["BD","NP","NP"]:["NP","BD"]});
 assert.equal(h.counts.search,1);assert.equal(h.counts.budget,1);
 await h.api.searchCachedPublicTenders({...filters,country:"GB"});assert.equal(h.counts.search,2,"geographic scopes must never share data");
 h.advance(60001);await h.api.searchCachedPublicTenders({...filters,q:"road works"});assert.equal(h.counts.search,3);
});
test("expired notices disappear even inside the short cache window; stats share only identical geographic scope",async()=>{
 const h=fixture();assert.ok((await h.api.getCachedPublicTender(ID)).item);h.advance(11000);assert.equal((await h.api.getCachedPublicTender(ID)).item,null);assert.equal(h.counts.detail,1);
 await h.api.getCachedTenderStats(filters);await h.api.getCachedTenderStats({...filters,q:"different",page:2,sector:"goods"});assert.equal(h.counts.stats,1);
 assert.ok(h.options.some(o=>o.revalidate===60));assert.ok(h.options.some(o=>o.revalidate===300));
});
test("shortlists use one sorted bounded batch, rejecting oversized, duplicate and malformed ID sets before reads",async()=>{
 const h=fixture(),second="edb636b8-1c11-4e70-b0aa-ff38d965c778";
 await h.api.getCachedTenderBatch([ID,second]);await h.api.getCachedTenderBatch([second,ID]);assert.equal(h.counts.batch,1);
 for(const ids of [[],[ID,ID],["unsafe"],Array.from({length:41},(_,i)=>ID.slice(0,-2)+String(i).padStart(2,"0"))])assert.equal((await h.api.getCachedTenderBatch(ids)).ok,false);
 assert.equal(h.counts.batch,1);
});
test("provider and budget failures remain explicit, are not cached as empty and do not leak diagnostics",async()=>{
 const h=fixture();h.fail(true);const response=await h.api.searchCachedPublicTenders(filters);assert.equal(response.ok,false);assert.doesNotMatch(JSON.stringify(response),/private provider/);
 h.fail(false);assert.equal((await h.api.searchCachedPublicTenders(filters)).ok,true);assert.equal(h.counts.search,2);
 const capped=fixture();capped.deny(true);assert.equal((await capped.api.searchCachedPublicTenders(filters)).status,429);assert.equal(capped.counts.search,0);
 const noCountry=fixture();await noCountry.api.searchCachedPublicTenders({...filters,country:""});assert.equal(noCountry.counts.budget,0);
});
test("CDN caching requires explicit country and language, and cannot extend a notice beyond its deadline",()=>{
 const h=fixture();assert.match(h.api.tenderResponseHeaders(new URLSearchParams("scope=world"),[])["Cache-Control"],/private, no-store/);
 assert.match(h.api.tenderResponseHeaders(new URLSearchParams("country=IN&lang=unsupported"),[])["Cache-Control"],/private/);
 assert.match(h.api.tenderResponseHeaders(new URLSearchParams("country=IN"),[])["Cache-Control"],/private/);
 assert.match(h.api.tenderResponseHeaders(new URLSearchParams("country=IN&lang=en"),[new Date(Date.now()+5000).toISOString()])["Cache-Control"],/s-maxage=[0-4],/);
});

test("recent stale verified notices are served with freshness disclosure during a refresh outage",async()=>{
 const h=fixture();
 const first=await h.api.searchCachedPublicTenders(filters);
 assert.equal(first.ok,true);
 h.serveStale(true);
 h.advance(6*60_000);
 h.record.deadline_at=new Date(Date.now()+3600000).toISOString();
 h.fail(true);
 const old=await h.api.searchCachedPublicTenders(filters);
 assert.equal(old.ok,true);
 assert.equal(old.snapshotStale,true);
 assert.ok(old.snapshotCheckedAt);
 assert.equal(h.counts.search,2);
 h.advance(20*60_000);
 const tooOld=await h.api.searchCachedPublicTenders(filters);
 assert.equal(tooOld.ok,false);
});

test("simultaneous cold visitors share one fill; an over-age persisted snapshot refreshes instead of failing the first visitor",async()=>{
 const h=fixture();await Promise.all(Array.from({length:50},()=>h.api.searchCachedPublicTenders(filters)));assert.equal(h.counts.search,1);assert.equal(h.counts.budget,1);
 h.serveStale(true);h.advance(6*60000);h.record.deadline_at=new Date(Date.now()+86400000).toISOString();h.record.title="Fresh notice after a quiet period";
 const next=await h.api.searchCachedPublicTenders(filters);assert.equal(next.ok,true);assert.equal(next.items[0].title,h.record.title);assert.equal(h.counts.search,2);
 const invalid=fixture();assert.equal((await invalid.api.searchCachedPublicTenders({...filters,q:"㍍".repeat(40)})).status,400);assert.equal(invalid.counts.search,0);
});

test("Worker detail reads bypass unavailable Next cache, keep quota and cache only active exact public records",async()=>{
 const h=fixture({worker:true});
 const first=await h.api.getCachedPublicTender(ID);
 assert.equal(first.ok,true);assert.equal(first.item.id,ID);
 assert.equal(h.counts.budget,1);assert.equal(h.counts.detail,1);
 assert.equal(h.regionalWrites(),1);
 assert.equal((await h.api.getCachedPublicTender(ID.toUpperCase())).item.id,ID);
 assert.equal(h.counts.detail,1);assert.equal(h.counts.budget,1);
 h.advance(11000);assert.equal((await h.api.getCachedPublicTender(ID)).item,null);
 assert.equal(h.counts.detail,2);
 const denied=fixture({worker:true});denied.deny(true);
 assert.equal((await denied.api.getCachedPublicTender(ID)).status,429);
 assert.equal(denied.counts.budget,1);assert.equal(denied.counts.detail,0);assert.equal(denied.regionalWrites(),0);
 const unavailable=fixture({worker:true});unavailable.fail(true);
 assert.equal((await unavailable.api.getCachedPublicTender(ID)).status,503);
 assert.equal(unavailable.regionalWrites(),0);
 const broken=fixture({worker:true,cacheFailure:true});
 assert.equal((await broken.api.getCachedPublicTender(ID)).item.id,ID);
 assert.equal(broken.counts.detail,1);assert.equal(broken.counts.budget,1);
 const preview=fixture({worker:true,environment:"preview"});
 assert.equal((await preview.api.getCachedPublicTender(ID)).item.id,ID);
 assert.equal(preview.regionalReads(),0);assert.equal(preview.regionalWrites(),0);
 assert.equal((await preview.api.getCachedPublicTender("invalid")).status,400);
 assert.equal(preview.counts.detail,1);
});
