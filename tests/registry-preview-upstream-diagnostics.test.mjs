import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const search=loadTenderTs("src/lib/real-estate/registry-search.ts");
const seo=loadTenderTs("src/lib/real-estate/property-seo.ts");
const filters=search.parseRegistryFilters({q:"Mumbai"}).filters;
const request=new Request("https://example.test/api/real-estate/registry-preview?q=Mumbai");
function setup(results){
 let calls=0,deadline,stored=0;
 const controller=new AbortController();
 const query={};
 for(const method of ["select","in","ilike","not","or","gte","lt","order","range","limit"])query[method]=()=>query;
 query.abortSignal=async signal=>{assert.equal(signal,controller.signal);const item=results[calls++];return typeof item==="function"?item(controller):item};
 const shield=loadTenderTs("src/lib/supabase/public-read-shield.ts",{"server-only":{}},{AbortSignal:{timeout(ms){deadline=ms;return controller.signal}}});
 const reader=loadTenderTs("src/lib/real-estate/registry-reader.ts",{"@/lib/supabase/public-client":{createAnonymousPublicClient:()=>({from:()=>query})},"@/lib/supabase/public-read-shield":shield,"@supabase/supabase-js":{createClient:()=>({from:()=>query})},"next/cache":{unstable_cache:fn=>fn},"./property-seo":seo,"./registry-search":search},{process:{env:{NEXT_PUBLIC_SUPABASE_URL:"https://fixture.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:"fixture"}},AbortSignal:{timeout(ms){deadline=ms;return controller.signal}}});
 const route=loadTenderTs("src/app/api/real-estate/registry-preview/route.ts",{"@/app/real-estate/registry/explorer-presentation":loadTenderTs("src/app/real-estate/registry/explorer-presentation.ts"),"@/lib/intelligence/infraPulse":{readInfraPulse:async()=>({})},"@/lib/security/public-edge-cache":{storePublicEdgeCache:async(_req,response)=>{stored++;return response}},"@/lib/real-estate/registry-reader":reader,"@/lib/real-estate/registry-search":search},{crypto:webcrypto});
 return {reader,route,metrics:()=>({calls,deadline,stored})};
}
test("Next registry reader has one bounded 5000ms deadline, and an abort never retries",async()=>{
 const s=setup([controller=>{controller.abort();return {data:null,error:{message:"raw private error"},status:0}}]);
 const response=await s.route.GET(request);
 assert.equal(response.status,503);assert.equal(response.headers.get("Cache-Control"),"no-store");
 assert.deepEqual(s.metrics(),{calls:1,deadline:5000,stored:0});
 assert.match(response.headers.get("X-GTH-Upstream-Diag"),/^op=registry_next_query;outcome=timeout;elapsed_ms=\d+;status=none;id=[a-f0-9-]{36}$/);
 assert.deepEqual(await response.json(),{error:"Registry data service is temporarily unavailable."});
});
test("Next registry retains one shared-deadline retry and success-only cache",async()=>{
 const s=setup([{data:null,error:{code:"57014",message:"statement timeout"},status:500},{data:[{id:1,slug:"public-project",title:"Public project",rera_id:"P12345678901",city:"Mumbai"}],error:null,status:200}]);
 const response=await s.route.GET(request);
 assert.equal(response.status,200);assert.equal((await response.json()).items.length,1);
 assert.deepEqual(s.metrics(),{calls:2,deadline:5000,stored:1});
});
test("Next registry classifies malformed responses and upstream HTTP failures without exposing raw diagnostics",async()=>{
 for(const [result,category,status] of [
  [{data:{private:"secret"},error:null,status:200},"malformed_response",200],
  [{data:[null],error:null,status:200},"malformed_response",200],
  [{data:null,error:{code:"OTHER",message:"private secret"},status:503},"http_error",503]
 ]){
  const s=setup([result]);
  const response=await s.route.GET(request);
  assert.equal(response.status,503);
  const diag=response.headers.get("X-GTH-Upstream-Diag");
  assert.match(diag,new RegExp("^op=registry_next_query;outcome="+category+";elapsed_ms=\\d+;status="+status+";id=[a-f0-9-]{36}$"));
  assert.doesNotMatch(diag,/private|secret|Mumbai|fixture/);
  assert.equal(s.metrics().stored,0);
  assert.deepEqual(await response.json(),{error:"Registry data service is temporarily unavailable."});
 }
});
test("Next comparison keeps existing 3000ms timeout",async()=>{
 const s=setup([{data:[],error:null,status:200}]);
 await s.reader.readRegistryComparison(["project-one","project-two"]);
 assert.equal(s.metrics().deadline,3000);
});
