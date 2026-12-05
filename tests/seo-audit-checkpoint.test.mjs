import test from "node:test";
import assert from "node:assert/strict";
import {auditWithCheckpoint} from "../scripts/seo-audit-checkpoint.mjs";
const result=(path,errors=[],retryable=false)=>({path,errors,warnings:[],issues:[],retryable});
test("336 checks retain 318 passes and retry only 18 explicit transient failures",async()=>{
 const paths=Array.from({length:336},(_,i)=>"/public/"+i),calls=new Map(),saved=[];
 const audit=await auditWithCheckpoint(paths,async path=>{
  const count=(calls.get(path)||0)+1;calls.set(path,count);
  return Number(path.split("/").at(-1))>=318&&count===1?result(path,["transient"],true):result(path);
 },{retryTransient:true,sleep:async()=>{},checkpoint:s=>saved.push(s)});
 assert.equal(audit.firstPass,318);assert.equal(audit.retried,18);assert.equal(audit.recovered,18);
 assert.ok(audit.results.every(r=>!r.errors.length));
 assert.ok(paths.slice(0,318).every(p=>calls.get(p)===1));
 assert.ok(paths.slice(318).every(p=>calls.get(p)===2));
 assert.equal(saved.at(-1).phase,"complete");assert.equal(saved.at(-1).pending.length,0);
 assert.equal(saved.at(-1).results.length,336);
});
test("permanent SEO errors, quota denial and blocked routes are never retried or erased",async()=>{
 const paths=["/pass","/quota","/bad-canonical","/transient"],calls=new Map();
 const a=await auditWithCheckpoint(paths,async p=>{
  calls.set(p,(calls.get(p)||0)+1);
  return p==="/pass"?result(p):result(p,["still failed"],p==="/transient");
 },{retryTransient:true,sleep:async()=>{}});
 assert.equal(a.firstPass,1);assert.equal(a.retried,1);assert.equal(a.recovered,0);
 assert.equal(a.results.filter(r=>r.errors.length).length,3);
 assert.equal(calls.get("/quota"),1);assert.equal(calls.get("/bad-canonical"),1);
});
test("cannot accept fabricated result identity or duplicate manifest",async()=>{
 await assert.rejects(auditWithCheckpoint(["/a","/a"],async p=>result(p)));
 await assert.rejects(auditWithCheckpoint(["/a"],async()=>result("/b")));
});
test("default audit never retries, including transient failures",async()=>{
 let n=0;const a=await auditWithCheckpoint(["/a"],async p=>{n++;return result(p,["transient"],true);});
 assert.equal(n,1);assert.equal(a.retried,0);assert.equal(a.results[0].errors.length,1);
});
