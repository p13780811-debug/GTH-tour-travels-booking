import test from "node:test";
import assert from "node:assert/strict";
import {auditAccess,classifyAccess,privateRoutes} from "../scripts/monitor-access-boundaries.mjs";
const reply=(status=401,headers={"cache-control":"no-store"})=>new Response(null,{status,headers});
test("anonymous access denies every fixed admin endpoint; requests cannot send credentials or follow redirects",async()=>{
 const seen=[];
 const report=await auditAccess({fetcher:async(url,opts)=>{
  seen.push(new URL(url).pathname);
  assert.equal(new URL(url).origin,"https://www.gthproglobal.com");
  assert.equal(opts.method,"GET");assert.equal(opts.redirect,"manual");
  assert.equal(opts.credentials,"omit");assert.equal(opts.cache,"no-store");
  assert.deepEqual(opts.headers,{Accept:"application/json"});
  assert.ok(opts.signal instanceof AbortSignal);
  return reply(seen.length%2?401:403);
 }});
 assert.deepEqual(seen,privateRoutes);assert.equal(report.checks,4);assert.equal(report.failures,0);
});
test("successful or redirected private routes and server errors cannot pass",()=>{
 for(const status of [200,204,301,302,307,404,429,500,503])assert.equal(classifyAccess(reply(status)),"unexpected_status");
});
test("missing or unsafe shared caching cannot pass even with an access denial",()=>{
 for(const headers of [{},{"cache-control":"private"},{"cache-control":"public, no-store"},{"cache-control":"no-store, max-age=60"},{"cache-control":"no-store","cdn-cache-control":"public"},{"cache-control":"no-store","cloudflare-cdn-cache-control":"s-maxage=60"},{"cache-control":"no-store","cf-cache-status":"HIT"},{"cache-control":"no-store","cf-cache-status":"STALE"}])
  assert.equal(classifyAccess(reply(403,headers)),"unsafe_cache");
 assert.equal(classifyAccess(reply(403,{"cache-control":"private, no-store, max-age=0","cf-cache-status":"DYNAMIC"})),"denied_no_store");
});
test("network and timeout failures remain failures without logging exception text",async()=>{
 const report=await auditAccess({fetcher:async()=>{throw Error("sensitive fixture text");}});
 assert.equal(report.failures,privateRoutes.length);
 assert.ok(report.results.every(row=>row.outcome==="network_or_timeout"&&row.status===0));
 assert.doesNotMatch(JSON.stringify(report),/sensitive fixture text/);
});
test("unexpected private body is cancelled without reading or exposing it",async()=>{
 let cancelled=0;
 const report=await auditAccess({fetcher:async()=>new Response(new ReadableStream({cancel(){cancelled++;}}),{status:200})});
 assert.equal(report.failures,privateRoutes.length);assert.equal(cancelled,privateRoutes.length);
 assert.ok(report.results.every(row=>Object.keys(row).sort().join(",")==="elapsed_ms,outcome,path,status"));
});
