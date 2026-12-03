import test from "node:test";
import assert from "node:assert/strict";
import {requiredWorkflows,verifyCandidate,verifyRelease} from "../scripts/cloudflare-release-evidence.mjs";
const sha="a".repeat(40),merge="b".repeat(40),release="c".repeat(40);
const green={status:"completed",conclusion:"success"};
const candidate=()=>({sha,prNumber:291,checks:[{...green,name:"build",head_sha:sha},{name:"repair",head_sha:sha,status:"completed",conclusion:"skipped"}],runs:requiredWorkflows.map((path,i)=>({...green,path,id:i+1,run_number:1,run_attempt:1,event:"pull_request",head_sha:sha,pull_requests:[{number:291}]}))});
test("all required workflow paths and exact SHA must be green",()=>{const x=candidate();assert.equal(verifyCandidate(x).workflow_count,requiredWorkflows.length);x.runs.pop();assert.throws(()=>verifyCandidate(x),/missing_workflow/);});
test("wrong SHA, other PR, pending check, unknown skip and failing latest run block certification",()=>{
 for(const mutation of [x=>x.checks[0].head_sha=merge,x=>x.runs[0].head_sha=merge,x=>x.runs[0].pull_requests=[{number:999}],x=>x.checks[0].status="in_progress",x=>x.checks[0].conclusion="skipped",x=>x.runs.push({...x.runs[0],run_attempt:2,conclusion:"failure"})]){
  const x=candidate();mutation(x);assert.throws(()=>verifyCandidate(x));
 }
});
const live=()=>({sha,releaseSha:release,pr:{merged:true,head:{sha},base:{ref:"main"},merge_commit_sha:merge},run:{...green,id:10,head_sha:release,head_branch:"main",path:".github/workflows/cloudflare-pr284-release.yml"},jobs:[{...green,name:"deploy",steps:[{...green,name:"Deploy approved merged application to existing public Worker"}]},{...green,name:"post-deployment-verification",steps:[{...green,name:"Reconfirm exact active version after live audits"}]}],comparison:{merge_base_commit:{sha:merge},behind_by:0,status:"ahead",files:[{filename:".github/workflows/cloudflare-pr284-release.yml",status:"modified"}]}});
test("successful guarded release is historical evidence, never a claim of current active version",()=>{assert.equal(verifyRelease(live()).current_active_version,"not_checked");});
test("failed live checks, absent deployment or version evidence, stale release and runtime drift fail closed",()=>{
 for(const mutation of [x=>x.run.conclusion="failure",x=>x.run.head_sha=merge,x=>x.pr.merged=false,x=>x.jobs[1].conclusion="failure",x=>x.jobs[1].steps=[],x=>x.comparison.files.push({filename:"src/app/page.tsx",status:"modified"}),x=>x.comparison.behind_by=1]){
  const x=live();mutation(x);assert.throws(()=>verifyRelease(x));
 }
});
