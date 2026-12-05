import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";

const id="edb636b8-1c11-4e70-b0aa-ff38d965c777";
const another="edb636b8-1c11-4e70-b0aa-ff38d965c778";
const start=Date.parse("2026-12-04T12:00:00Z");
const privateFailure="private gateway body diagnostic";
const row={
 id,title:"Source-backed example notice with an active offer window",
 buyer:"Verified Procurement Unit",country_code:"IN",sector:"works",
 summary:"Original source-backed procurement summary with enough detail to identify this notice and review the purchase authorization, scope, deadline and official tender requirements.",
 deadline_at:new Date(start+3600000).toISOString(),source_name:"Official procurement source",
 source_reference:"FIXTURE-01",source_url:"https://authority.test/notice/FIXTURE-01"
};
const success=(data={...row})=>({data,error:null,status:200});
const failure=status=>({data:null,error:{message:privateFailure},status});
function fixture(responses,{deny=0,abortBudget=0,shared=false}={}){
 let time=start,reads=0,budget=0,puts=0;
 const timeoutMs=[],reservations=[],diagnostics=[],requests=[],cache=new Map(),controllers=new Map();
 let retryTransportAborted=false,primaryTransportAborted=false;
 const clock=class extends Date{static now(){return time;}};
 const AbortFixture={
  any:AbortSignal.any.bind(AbortSignal),
  timeout(ms){timeoutMs.push(ms);const ac=new AbortController();controllers.set(ac.signal,ac);return ac.signal;}
 };
 const catalog=loadTenderTs("src/lib/tender/catalog.ts",{"@supabase/supabase-js":{createClient:(_url,_key,settings)=>{
  assert.equal(settings.auth.persistSession,false);
  return {from(table){
   assert.equal(table,"tenders");
   const filter=new Map();
   return {
    select(cols){assert.match(cols,/id,title,buyer,country_code/);assert.doesNotMatch(cols,/\*/);return this;},
    eq(key,value){filter.set(key,value);return this;},
    gt(key,value){filter.set(key,value);return this;},
    async maybeSingle(){
     assert.equal(filter.get("status"),"published");
     assert.equal(filter.get("source_verified"),true);
     assert.equal(filter.get("is_public"),true);
     assert.ok(filter.get("deadline_at"));
     requests.push(filter.get("id"));
     const next=responses[reads++];
     if(!next)throw Error("unbudgeted unexpected request");
     time+=next.ms||0;
     if(next.abortRetryTransport||next.abortPrimaryTransport)await settings.global.fetch("https://catalogue.test/rest/v1/tenders");
     return next.value;
    }
   };
  }};
 }}},{Date:clock,AbortSignal:AbortFixture,process:{env:{NEXT_PUBLIC_SUPABASE_URL:"https://catalogue.test",NEXT_PUBLIC_SUPABASE_ANON_KEY:"new-test-anonymous-key"}},
 fetch:(_url,request)=>{
  const retry=reservations.at(-1);
  const position=timeoutMs.findIndex(ms=>ms===(retry===null?3000:retry));
  assert.ok(position>=0&&(retry===null||retry<5000));
  [...controllers.values()][position].abort();
  if(retry===null)primaryTransportAborted=request.signal.aborted;
  else retryTransportAborted=request.signal.aborted;
  throw Error(privateFailure);
 }});
 const shield=loadTenderTs("src/lib/supabase/public-read-shield.ts",{"server-only":{}},{Date:clock,AbortSignal:AbortFixture});
 const reader=loadTenderTs("src/lib/tender/public-reader.ts",{
  "server-only":{},"next/cache":{unstable_cache:fn=>fn},
  "./catalog":catalog,"@/lib/supabase/public-read-shield":shield,
  "./read-budget":{
   reserveTenderRefresh:async()=>{
    budget++;reservations.push(null);
    if(budget===deny)throw {status:429,error:privateFailure};
   },
   reserveTenderDetailRetry:async signal=>{
    budget++;reservations.push(timeoutMs.at(-1));
    if(budget===deny)throw {status:429,error:privateFailure};
    if(budget===abortBudget)controllers.get(signal).abort();
   }
  },
 },{Date:clock,AbortSignal:AbortFixture,process:{env:{GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:"production",...(shared?{UPSTASH_REDIS_REST_URL:"https://redis.test",UPSTASH_REDIS_REST_TOKEN:"fixture"}:{})}},
 caches:{default:{match:async key=>cache.get(key.url)?.clone(),put:async(key,value)=>{cache.set(key.url,value.clone());puts++;}}},
 console:{warn:(msg,category)=>diagnostics.push([msg,category]),info:(msg,category)=>diagnostics.push([msg,category])}});
 const seo=loadTenderTs("src/lib/seo/public-listings.ts",{"@/lib/seo/site":{siteUrl:path=>"https://gth.test"+path}},{Date:clock});
 const node=()=>null;
 const markup=(type,props)=>({type,props});
 const page=loadTenderTs("src/app/tender/[id]/page.tsx",{
  "react/jsx-runtime":{jsx:markup,jsxs:markup,Fragment:"fragment"},
  "react":{cache:fn=>{const calls=new Map();return key=>{if(!calls.has(key))calls.set(key,fn(key));return calls.get(key);};}},
  "next/link":"a","next/navigation":{notFound(){throw Error("actual Next not found");}},
  "lucide-react":Object.fromEntries(["ArrowLeft","ArrowUpRight","CalendarDays","Globe2","ShieldCheck"].map(key=>[key,node])),
  "@/lib/tender/public-reader":reader,"@/lib/tender/catalog":catalog,
  "@/lib/seo/site":{siteUrl:path=>"https://gth.test"+path,isPublicLaunch:()=>true},
  "@/lib/seo/public-listings":seo,"@/lib/seo/vertical-structured-data":{tenderNoticeSchema:()=>({})},
  "@/lib/tender/localization":{resolveTenderAudience:async()=>({language:"en"})},
  "@/lib/tender/discovery-workspace":{formatTenderBudget:()=>""},
  "@/components/tender/TenderDiscoveryActions":{TenderSaveCompare:node,TenderDeadlineDownload:node},
  ...Object.fromEntries(["share/ViralCardGenerator","tender/TenderPursuitPlanner","tender/TenderBidGenerator","seo/JsonLd",
   "tender/TenderIntelligencePanel","tender/TenderDecisionPitch"].map(key=>["@/components/"+key,node]))
 },{Date:clock});
 return {reader,seo,page,reads:()=>reads,budget:()=>budget,puts:()=>puts,diagnostics,requests,reservations,timeoutMs,retryTransportAborted:()=>retryTransportAborted,primaryTransportAborted:()=>primaryTransportAborted};
}
const entry={value:success()};
const gateway={value:failure(503)};
function metadata(h,result){
 return h.seo.tenderMetadata(result.ok?result.item:null,id,true);
}
test("502/503/504 can recover one exact public detail, reserving twice and caching only genuine success",async()=>{
 for(const status of [502,503,504]){
  const f=fixture([{value:failure(status),ms:1200},entry]);
  const answer=await f.reader.getCachedPublicTender(id);
  assert.equal(answer.item.id,id);
  assert.deepEqual(f.requests,[id,id]);
  assert.deepEqual(f.reservations,[null,3800]);
  assert.equal(f.puts(),1);
  assert.deepEqual(f.diagnostics,[["Public tender detail recovered","postgrest_gateway_retry"]]);
  const seo=metadata(f,answer);
  assert.equal(seo.alternates.canonical,"https://gth.test/tender/"+id);
  assert.equal(seo.robots.index,true);
  assert.equal((await f.reader.getCachedPublicTender(id)).item.id,id);
  assert.equal(f.budget(),2,"existing regional cache remains budget-free");
 }
});
test("quota denial, no deadline room, or exhausted retry budget do not trigger another data read",async()=>{
 for(const [f,status,reads,budget,diagnostic] of [
  [fixture([entry],{deny:1}),429,0,1,"quota"],
  [fixture([gateway,entry],{deny:2}),429,1,2,"quota"],
  [fixture([gateway,entry],{abortBudget:2}),503,1,2,"deadline"],
  [fixture([{value:failure(504),ms:4100},entry]),503,1,1,"postgrest_gateway"],
 ]){
  const answer=await f.reader.getCachedPublicTender(id);
  assert.equal(answer.ok,false);
  assert.equal(answer.status,status);
  assert.equal(f.reads(),reads);
  assert.equal(f.budget(),budget);
  assert.equal(f.puts(),0);
  assert.equal(f.diagnostics.at(-1)?.[1],diagnostic);
  assert.doesNotMatch(JSON.stringify({answer,logs:f.diagnostics}),/private gateway body|FIXTURE-01/);
  assert.equal(metadata(f,answer).robots.index,false);
  assert.equal(metadata(f,answer).alternates,undefined);
 }
});
test("no retry or counterfeit indexability on absence, expiration or non-gateway response",async()=>{
 for(const response of [success(null),success({...row,deadline_at:new Date(start).toISOString()}),failure(429),failure(500),failure(400),failure(0)]){
  const f=fixture([{value:response},entry]);
  const outcome=await f.reader.getCachedPublicTender(id);
  assert.equal(f.reads(),1);
  assert.equal(f.budget(),1);
  assert.equal(f.puts(),0);
  assert.equal(metadata(f,outcome).robots.index,false);
 }
 const f=fixture([gateway,{value:success(null)},entry]);
 const absent=await f.reader.getCachedPublicTender(id);
 assert.equal(absent.ok,true);
 assert.equal(absent.item,null);
 assert.equal(f.reads(),2);
 assert.equal(metadata(f,absent).robots.index,false);
});
test("the third failed guarded read still opens the existing circuit and prevents a paid retry read",async()=>{
 const f=fixture([gateway,gateway,gateway,entry]);
 await f.reader.getCachedPublicTender(id);
 const limited=await f.reader.getCachedPublicTender(another);
 assert.equal(limited.ok,false);
 assert.equal(f.reads(),3);
 assert.equal(f.diagnostics.at(-1)?.[1],"circuit_open");
 assert.equal(f.puts(),0);
});

test("retry quota reservation observes the existing limiter and absolute cancellation without DB fallback",async()=>{
 const parent=new AbortController();let limiterReads=0,databaseReads=0;
 class RequestError extends Error{constructor(message,status){super(message);this.status=status;}}
 const budget=loadTenderTs("src/lib/tender/read-budget.ts",{
  "server-only":{},"@/lib/security/request":{RequestError},
  "@supabase/supabase-js":{createClient(){databaseReads++;throw Error("unexpected database fallback");}},
  "@/lib/security/rate-limit":{async enforceRateLimit(_request,scope,identity,_environment,signal){
   limiterReads++;
   assert.equal(scope,"tender_reads");assert.equal(identity,"shared-public-catalogue");
   assert.equal(signal.aborted,false);
   parent.abort();
   assert.equal(signal.aborted,true);
   throw new RequestError(privateFailure,503);
  }}
 },{process:{env:{UPSTASH_REDIS_REST_URL:"https://redis.test",UPSTASH_REDIS_REST_TOKEN:"fixture"}}});
 await assert.rejects(budget.reserveTenderDetailRetry(parent.signal),error=>error.status===503);
 assert.equal(limiterReads,1);
 assert.equal(databaseReads,0);
 await assert.rejects(budget.reserveTenderDetailRetry(parent.signal),error=>error.status===503);
 assert.equal(limiterReads,1,"an already aborted retry consumes no additional quota");
});

test("the actual Tender entry coalesces metadata and body and stays noindex when the retry deadline aborts the wire read",async()=>{
 const props={params:Promise.resolve({id})};
 const f=fixture([{value:failure(503),ms:1200},entry]);
 const [qualified,rendered]=await Promise.all([f.page.generateMetadata(props),f.page.default(props)]);
 assert.equal(qualified.alternates.canonical,"https://gth.test/tender/"+id);
 assert.equal(qualified.robots.index,true);
 assert.match(JSON.stringify(rendered),/Source-backed example notice/);
 assert.equal(f.reads(),2,"one shared detail resolution for metadata and body");
 const expired=fixture([{value:failure(503),ms:1200},{...entry,abortRetryTransport:true}]);
 const [unqualified,unavailable]=await Promise.all([expired.page.generateMetadata(props),expired.page.default(props)]);
 assert.equal(expired.retryTransportAborted(),true);
 assert.equal(expired.reads(),2);
 assert.equal(expired.puts(),0);
 assert.equal(unqualified.robots.index,false);
 assert.equal(unqualified.alternates,undefined);
 assert.match(JSON.stringify(unavailable),/Tender record unavailable/);
 assert.doesNotMatch(JSON.stringify({unavailable,logs:expired.diagnostics}),/private gateway body diagnostic/);
});

test("retry-only shared limiter failure never invokes the DB quota writer; primary fallback remains available",async()=>{
 let limiterCalls=0,rpcCalls=0;
 class RequestError extends Error{constructor(message,status){super(message);this.status=status;}}
 const deps={
  "server-only":{},"@/lib/security/request":{RequestError},
  "@/lib/security/rate-limit":{async enforceRateLimit(){limiterCalls++;throw new RequestError(privateFailure,503);}},
  "@supabase/supabase-js":{createClient(){return {rpc(name){
   assert.equal(name,"tender_reserve_fallback_read");rpcCalls++;
   return {abortSignal:async()=>({data:true,error:null})};
  }};}}
 };
 const deployed={UPSTASH_REDIS_REST_URL:"https://redis.test",UPSTASH_REDIS_REST_TOKEN:"fixture",
  NEXT_PUBLIC_SUPABASE_URL:"https://catalogue.test",SUPABASE_SERVICE_ROLE_KEY:"fixture-private",VERCEL_ENV:"production"};
 const budget=loadTenderTs("src/lib/tender/read-budget.ts",deps,{process:{env:deployed}});
 await assert.rejects(budget.reserveTenderDetailRetry(new AbortController().signal),error=>error.status===503);
 assert.equal(limiterCalls,1);
 assert.equal(rpcCalls,0,"an unavailable Redis cannot start a second quota-writer RPC");
 await budget.reserveTenderRefresh();
 assert.equal(limiterCalls,2,"retry failure did not activate the first-read fallback cooldown");
 assert.equal(rpcCalls,1,"the original primary fallback remains available");
 await assert.rejects(budget.reserveTenderDetailRetry(new AbortController().signal),error=>error.status===503);
 assert.equal(limiterCalls,2,"existing Redis fallback cooldown blocks retries");
 assert.equal(rpcCalls,1);
 const missing=loadTenderTs("src/lib/tender/read-budget.ts",deps,{process:{env:{...deployed,UPSTASH_REDIS_REST_TOKEN:""}}});
 await assert.rejects(missing.reserveTenderDetailRetry(new AbortController().signal),error=>error.status===503);
 assert.equal(limiterCalls,2);
 assert.equal(rpcCalls,1);
});

test("first transport deadline cancels real wire I/O and recovers with one shared reservation inside the unchanged 5s envelope",async()=>{
 const f=fixture([{value:failure(0),ms:3000,abortPrimaryTransport:true},entry],{shared:true});
 const outcome=await f.reader.getCachedPublicTender(id);
 assert.equal(f.primaryTransportAborted(),true);
 assert.equal(outcome.ok,true);
 assert.equal(outcome.item.id,id);
 assert.deepEqual(f.requests,[id,id]);
 assert.deepEqual(f.reservations,[null,2000]);
 assert.equal(f.puts(),1);
 assert.equal(metadata(f,outcome).robots.index,true);
 assert.deepEqual(f.diagnostics,[["Public tender detail recovered","postgrest_transport_retry"]]);
});
test("early transport deadline never bypasses denied shared retry quota",async()=>{
 const f=fixture([{value:failure(0),ms:3000,abortPrimaryTransport:true},entry],{shared:true,deny:2});
 const outcome=await f.reader.getCachedPublicTender(id);
 assert.equal(f.primaryTransportAborted(),true);
 assert.equal(outcome.status,429);
 assert.equal(f.reads(),1);
 assert.equal(f.puts(),0);
 assert.equal(metadata(f,outcome).robots.index,false);
});
test("known status-zero transport errors recover once; arbitrary status-zero errors and unconfigured limiters never retry",async()=>{
 const transient={data:null,error:{message:"TypeError: fetch failed"},status:0};
 const f=fixture([{value:transient,ms:500},entry],{shared:true});
 assert.equal((await f.reader.getCachedPublicTender(id)).item.id,id);
 assert.deepEqual(f.reservations,[null,4500]);
 for(const [value,shared] of [[failure(0),true],[transient,false]]){
  const g=fixture([{value},entry],{shared});
  assert.equal((await g.reader.getCachedPublicTender(id)).ok,false);
  assert.equal(g.reads(),1);
  assert.equal(g.puts(),0);
 }
});
test("a second transport failure stays unavailable, never cached or falsely indexable",async()=>{
 const transient={data:null,error:{message:"TypeError: fetch failed"},status:0};
 const f=fixture([{value:transient,ms:600},{value:transient,ms:1000},entry],{shared:true});
 const outcome=await f.reader.getCachedPublicTender(id);
 assert.equal(outcome.ok,false);
 assert.equal(outcome.status,503);
 assert.equal(f.reads(),2);
 assert.equal(f.puts(),0);
 assert.equal(metadata(f,outcome).robots.index,false);
 assert.equal(f.diagnostics.at(-1)?.[1],"postgrest_transport");
});

test("Worker exact Tender detail uses bounded no-store public REST without SDK or additional reads",async()=>{
 let calls=0;
 const clock=class extends Date{static now(){return start;}};
 const catalog=loadTenderTs("src/lib/tender/catalog.ts",{"@supabase/supabase-js":{createClient(){assert.fail("Worker detail must not initialize SDK");}}},{
  Date:clock,TextDecoder,process:{env:{GTH_CLOUDFLARE_INGRESS:"1",NEXT_PUBLIC_SUPABASE_URL:"https://corefixture.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:"sb_publishable_fixture"}},
  fetch:async(input,init)=>{
   calls++;
   const u=new URL(input);
   assert.equal(u.origin,"https://corefixture.supabase.co");
   assert.equal(u.pathname,"/rest/v1/tenders");
   assert.equal(u.searchParams.get("id"),"eq."+id);
   assert.equal(u.searchParams.get("status"),"eq.published");
   assert.equal(u.searchParams.get("source_verified"),"eq.true");
   assert.equal(u.searchParams.get("is_public"),"eq.true");
   assert.equal(u.searchParams.get("limit"),"1");
   assert.ok(u.searchParams.get("deadline_at").startsWith("gt."));
   assert.doesNotMatch(u.searchParams.get("select"),/\*/);
   assert.equal(init.headers.apikey,"sb_publishable_fixture");
   assert.equal(init.headers.Authorization,undefined);
   assert.equal(init.cache,"no-store");
   assert.equal(init.redirect,"manual");
   assert.equal(init.method,"GET");
   assert.ok(init.signal);
   return Response.json([row]);
  }
 });
 assert.equal((await catalog.getPublicTender(id)).item.id,id);
 assert.equal(calls,1);
 assert.equal((await catalog.getPublicTender("invalid")).status,400);
 assert.equal(calls,1);
});
test("Worker detail REST rejects wrong identity, oversized data, and nonpublic credentials; classifies gateway without fake content",async()=>{
 const clock=class extends Date{static now(){return start;}};
 function create(reply,key="sb_publishable_fixture"){
  return loadTenderTs("src/lib/tender/catalog.ts",{"@supabase/supabase-js":{createClient(){assert.fail("unexpected SDK");}}},{
   Date:clock,TextDecoder,process:{env:{GTH_CLOUDFLARE_INGRESS:"1",NEXT_PUBLIC_SUPABASE_URL:"https://corefixture.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:key}},fetch:reply
  });
 }
 assert.equal((await create(async()=>Response.json([{...row,id:another}])).getPublicTender(id)).ok,false);
 assert.equal((await create(async()=>Response.json([{...row,summary:"x".repeat(129000)}])).getPublicTender(id)).ok,false);
 assert.equal((await create(async()=>Response.json([])).getPublicTender(id)).item,null);
 assert.equal((await create(async()=>new Response("unavailable",{status:503})).getPublicTender(id)).retryableGateway,true);
 assert.equal((await create(async()=>{throw Error("transport");}).getPublicTender(id)).retryableTransport,true);
 assert.equal((await create(()=>assert.fail("private credential must never be sent"),"sb_secret_fixture").getPublicTender(id)).ok,false);
});
