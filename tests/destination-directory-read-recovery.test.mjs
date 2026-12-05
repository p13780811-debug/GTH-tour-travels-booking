import test from "node:test";
import assert from "node:assert/strict";
import {readDirectoryWithRecovery} from "../src/app/destinations/directory-read-recovery.ts";

test("temporary HTTP gateway failure gets one fresh anonymous read within the same budget",async()=>{
 const result={status:200,error:null,data:[{slug:"london-gb",country:"United Kingdom"}]}, signals=[];
 const got=await readDirectoryWithRecovery(signal=>{
   signals.push(signal);
   return Promise.resolve(signals.length===1?{status:503,error:{code:"unknown"}}:result);
 });
 assert.strictEqual(got,result);
 assert.equal(signals.length,2);
 assert.notStrictEqual(signals[0],signals[1]);
});

test("persistent temporary failure stops after the second attempt",async()=>{
 let calls=0;
 const unavailable={status:502,error:{code:"temporarily_unavailable"}};
 assert.strictEqual(await readDirectoryWithRecovery(async()=>{calls++;return unavailable}),unavailable);
 assert.equal(calls,2);
});

test("empty successful results, invalid filters, and rate limits are never retried",async()=>{
 for(const value of [{status:200,error:null,data:[]},{status:400,error:{}},{status:401,error:{}},{status:403,error:{}},{status:429,error:{}}]){
  let calls=0;
  assert.strictEqual(await readDirectoryWithRecovery(async()=>{calls++;return value}),value);
  assert.equal(calls,1);
 }
});

test("first timeout does not publish stale results and retries only with a separate live signal",async()=>{
 let calls=0;
 const result={status:200,error:null,data:[{slug:"mumbai-in"}]};
 const got=await readDirectoryWithRecovery(async signal=>{
  calls++;
  if(calls===1){
   await new Promise(resolve=>setTimeout(resolve,40));
   assert.equal(signal.aborted,true);
   return {status:200,error:null,data:[]};
  }
  assert.equal(signal.aborted,false);
  return result;
 },400,20);
 assert.strictEqual(got,result);assert.equal(calls,2);
});

test("only recognized SDK network failures at status zero qualify",async()=>{
 for(const [message,expected] of [["TypeError: fetch failed",2],["client configuration invalid",1]]){
  let calls=0;const first={status:0,error:{message}},success={status:200,error:null,data:[]};
  const r=await readDirectoryWithRecovery(async()=>++calls===1?first:success);
  assert.equal(calls,expected);assert.strictEqual(r,expected===2?success:first);
 }
});
