import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import ts from "typescript";
function load(file,env={}){
 const cache=new Map();
 function module(file){
  if(cache.has(file))return cache.get(file);
  const exports={};cache.set(file,exports);
  const code=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{exports,require:specifier=>specifier==="server-only"?{}:module(path.resolve(path.dirname(file),specifier+".ts")),URL,URLSearchParams,Date,AbortSignal,Response,Request,process:{env},fetch:()=>{throw Error("Unexpected network")}}, {timeout:1500});
  return exports;
 }
 return module(path.resolve(file));
}
const env={TRAVELPAYOUTS_TOKEN:"test-only-token",TRAVELPAYOUTS_MARKER:"123",TRAVELPAYOUTS_TRS:"456"};
test("static fallback spans all requested verticals, no fabricated codes, no network",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts");
 const {payload,ttl}=await loadDeals();
 assert.equal(payload.source,"approved_config");assert.equal(payload.apiLinks,0);assert.equal(ttl,300);
 assert.equal(payload.offers.length,19);
 for(const category of ["Flights","Hotels","Trains & buses","Tours & experiences","Transfers"])assert.ok(payload.offers.some(x=>x.category===category));
 assert.ok(payload.offers.every(x=>x.kind==="partner_search"&&!x.code));
});
test("official API batches, credentials server-side, unsafe and unassociated URLs rejected",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts",env);
 const calls=[];
 const {payload,ttl}=await loadDeals(Date.now(),async(url,init)=>{
  calls.push({url,init});
  const body=JSON.parse(init.body);
  return Response.json({code:"success",result:{marker:123,trs:456,links:body.links.map(x=>({url:x.url,code:"success",partner_url:x.url.includes("aviasales")?"https://aviasales.tp.st/abc123":"https://evil.example/abc123"}))}});
 });
 assert.equal(calls.length,2);
 assert.ok(calls.every(x=>x.url==="https://api.travelpayouts.com/links/v1/create"&&JSON.parse(x.init.body).links.length<=10&&x.init.headers["X-Access-Token"]===env.TRAVELPAYOUTS_TOKEN));
 assert.equal(payload.apiLinks,1);assert.equal(payload.source,"mixed");assert.equal(ttl,300);
 assert.ok(!JSON.stringify(payload).includes("test-only-token"));assert.ok(!JSON.stringify(payload).includes("evil.example"));
});
test("complete link refresh uses 12h TTL; upstream errors preserve same fallback",async()=>{
 const {loadDeals}=load("src/lib/travel/deals-feed.ts",env);
 const ok=await loadDeals(Date.now(),async(url,init)=>Response.json({code:"success",result:{marker:123,trs:456,links:JSON.parse(init.body).links.map(x=>({url:x.url,code:"success",partner_url:"https://tpo.lv/abc123"}))}}));
 assert.equal(ok.ttl,43200);assert.equal(ok.payload.apiLinks,18);
 const failed=await loadDeals(Date.now(),async()=>{throw Error("offline");});
 assert.equal(failed.payload.source,"approved_config");assert.equal(failed.payload.offers.length,19);
});
test("fixed cache key rejects arbitrary parameters and private request headers",()=>{
 const {publicReadCacheKey}=load("src/lib/security/public-edge-cache.ts");
 assert.equal(publicReadCacheKey(new Request("https://example.com/api/deals")).policy.ttl,43200);
 assert.equal(publicReadCacheKey(new Request("https://example.com/api/deals?url=evil")),null);
 assert.equal(publicReadCacheKey(new Request("https://example.com/api/deals",{headers:{cookie:"test"}})),null);
});
