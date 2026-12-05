import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const create=(globals={})=>loadTenderTs("src/lib/supabase/public-read-shield.ts",{"server-only":{}},globals).createPublicReadShield;
test("public read shield rejects invalid deadlines and does not run canceled caller work",async()=>{
 const make=create();assert.throws(()=>make({deadlineMs:5001}),/Invalid/);
 const shield=make({deadlineMs:50});const caller=new AbortController();caller.abort();let calls=0;
 await assert.rejects(shield.run(async()=>{calls++;return []},caller.signal),{category:"caller_aborted"});
 assert.equal(calls,0);
});
test("public read shield shares caller deadline, cancels I/O and sanitizes error",async()=>{
 const shield=create()({deadlineMs:20});
 const hold=setTimeout(()=>{},1000);
 try{
  await assert.rejects(shield.run(signal=>new Promise((_resolve,reject)=>signal.addEventListener("abort",()=>reject(Error("private upstream message")),{once:true}))),{category:"deadline",message:"deadline"});
 }finally{clearTimeout(hold);}
 const caller=new AbortController();
 await assert.rejects(shield.run(async signal=>{caller.abort();assert.equal(signal.aborted,true);throw Error("secret");},caller.signal),{category:"caller_aborted",message:"caller_aborted"});
 assert.equal(await shield.run(async()=>42),42);
});
test("public read circuit opens after three completed failures and recovers after cooldown",async()=>{
 let now=1000,calls=0;
 const shield=create({Date:{now:()=>now}})({deadlineMs:50,cooldownMs:1000});
 const bad=async()=>{calls++;throw Error("private upstream payload")};
 for(let i=0;i<3;i++)await assert.rejects(shield.run(bad),{category:"upstream_unavailable",message:"upstream_unavailable"});
 await assert.rejects(shield.run(bad),{category:"circuit_open"});
 assert.equal(calls,3);
 now+=1001;assert.equal(await shield.run(async()=>7),7);
 await assert.rejects(shield.run(bad),{category:"upstream_unavailable"});
 assert.equal(await shield.run(async()=>8),8);
});
test("caller cancellation cannot open circuit and aborted success is never accepted",async()=>{
 const shield=create()({deadlineMs:100,failureThreshold:1});
 const c=new AbortController();
 await assert.rejects(shield.run(async()=>{c.abort();return ["not accepted"]},c.signal),{category:"caller_aborted"});
 assert.equal(await shield.run(async()=>null),null);
});
test("mobile destination catalog keeps narrow projections, page cap, bounded signals and success-only cache",async()=>{
 const {readFileSync}=await import("node:fs");
 const source=readFileSync("src/lib/mobile/destination-catalog.ts","utf8");
 assert.match(source,/pageShield\.run/);assert.match(source,/detailShield\.run/);
 assert.match(source,/const size=24/);assert.match(source,/data\.length>size/);
 assert.equal((source.match(/\.select\("slug,name,country,country_code"/g)||[]).length,2);
 assert.match(source,/\.abortSignal\(boundedSignal\)/);assert.match(source,/\.abortSignal\(signal\)/);
 assert.match(source,/unstable_cache\(/);assert.match(source,/resolveDestinationRow<Row>\(id,country,/);assert.match(source,/match\.status==="missing"&&!country/);
});

test("server-only public client is isolated from browser auth and rejects recognizable privileged keys",()=>{
 const calls=[];
 const make=key=>loadTenderTs("src/lib/supabase/public-client.ts",{"server-only":{},"@supabase/supabase-js":{createClient:(...args)=>{calls.push(args);return {fixture:true}}}},{process:{env:{NEXT_PUBLIC_SUPABASE_URL:"https://fixture.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:key}},atob}).createAnonymousPublicClient();
 assert.equal(make("sb_secret_fixture"),null);
 const jwt=role=>"header."+Buffer.from(JSON.stringify({role})).toString("base64url")+".signature";
 assert.equal(make(jwt("service_role")),null);
 assert.equal(make(jwt("authenticated")),null);
 assert.equal(calls.length,0);
 assert.equal(make(jwt("anon")).fixture,true);
 assert.equal(make("sb_publishable_fixture").fixture,true);
 assert.equal(calls[0][2].auth.persistSession,false);
 assert.equal(calls[0][2].auth.autoRefreshToken,false);
 assert.equal(calls[0][2].auth.detectSessionInUrl,false);
});

test("country-qualified mobile lookup uses one bounded exact-country query and retains fallback guard",async()=>{
 const {readFileSync}=await import("node:fs");
 const s=readFileSync("src/lib/mobile/destination-catalog.ts","utf8");
 assert.match(s,/detailShield=createPublicReadShield\(\{deadlineMs:5000\}\)/);
 assert.match(s,/resolveDestinationRowBatched<Row>\(id,country,/);
 assert.match(s,/\.in\("slug",\[\.\.\.slugs\]\)\.eq\("country",country\)\.limit\(5\)\.abortSignal\(signal\)/);
 assert.match(s,/gth-mobile-world-city-identity-v5/);
 assert.match(s,/fallback:match\.status==="missing"&&!country/);
});
