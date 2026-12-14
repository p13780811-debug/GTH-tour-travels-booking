import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {assertOwnerPreview} from "../scripts/release-open-preview-evidence.mjs";
const a="a".repeat(40),b="b".repeat(40),c="c".repeat(40),t="d".repeat(40);
const version="12345678-1234-1234-1234-123456789abc";
const repo="p13780811-debug/GTH-tour-travels-booking";
function fixture(){
 const run={id:123,path:".github/workflows/cloudflare-open-pr-preview.yml",head_branch:"main",head_sha:a,event:"workflow_run",status:"completed",conclusion:"success",updated_at:"2026-12-14T10:00:00Z"};
 return {commit:{sha:c,parents:[{sha:a},{sha:b}],tree:{sha:t}},pr:{number:42,merged:true,merge_commit_sha:c,head:{sha:b,repo:{full_name:repo}},base:{ref:"main"},headTree:t,merged_by:{login:"p13780811-debug"},merged_at:"2026-12-14T11:00:00Z"},run,jobs:["preview","GTH PRO Browser QA","verify-preview-unchanged"].map(name=>({name,run_id:run.id,status:"completed",conclusion:"success"})),receipt:{pr:42,head:b,tree:t,version,scope:"core",run:"123",control:a}};
}
test("only exact owner merge with earlier trusted verified preview can release",()=>{
 assert.equal(assertOwnerPreview(fixture()),version);
 for(const mutate of [x=>x.pr.merged_by.login="other",x=>x.run.event="pull_request",x=>x.run.head_sha=b,x=>x.run.updated_at="2026-12-14T12:00:00Z",x=>x.jobs[1].conclusion="failure",x=>x.receipt.head=a,x=>x.receipt.tree=b,x=>x.receipt.run="999",x=>x.receipt.version="",x=>x.commit.tree.sha=b,x=>x.run.conclusion="failure"]){
  const f=fixture();mutate(f);assert.throws(()=>assertOwnerPreview(f));
 }
});
const source=readFileSync(new URL("../scripts/cloudflare-stage.mjs",import.meta.url),"utf8");
const helper=source.split("// BEGIN bounded read-only Cloudflare API retry\n")[1].split("// END bounded read-only Cloudflare API retry")[0];
const retry=runInNewContext(helper+"\nreadCloudflareJson");
const response=(status,body)=>({ok:status===200,status,json:async()=>body});
test("transient inventory GET retry succeeds without redeploy",async()=>{
 let n=0; const notes=[];
 const result=await retry("https://example.invalid",{},"inventory",{fetcher:async()=>{n++;if(n===1)throw Error("private detail");return n===2?response(503,{}):response(200,{success:true})},pause:async()=>{},report:s=>notes.push(s),timeout:()=>undefined});
 assert.equal(result.success,true);assert.equal(n,3);assert.equal(notes.length,2);assert.ok(notes.every(s=>!s.includes("private detail")));
});
test("authorization errors are not retried and exhausted transient reads fail closed",async()=>{
 for(const [status,expected] of [[403,1],[503,3],[429,3]]){
  let n=0;
  await assert.rejects(retry("https://example.invalid",{},"inventory",{fetcher:async()=>{n++;return response(status,{})},pause:async()=>{},report:()=>{},timeout:()=>undefined}));
  assert.equal(n,expected);
 }
});
