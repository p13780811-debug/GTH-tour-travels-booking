import {execFileSync} from "node:child_process";
import {appendFileSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {verifyMergedEvidence,impactPlan,assertReleaseBaseline,verifyProtectedPreviewReceipt,resolveApplicationMerge,protectedPreviewWorkflow} from "./release-policy.mjs";
const repo="p13780811-debug/GTH-tour-travels-booking";
const sha=process.env.GITHUB_SHA;
if(process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REF!=="refs/heads/main"||!["push","workflow_dispatch"].includes(process.env.GITHUB_EVENT_NAME))throw Error("Untrusted release invocation");
const get=path=>JSON.parse(execFileSync("gh",["api","repos/"+repo+"/"+path],{encoding:"utf8",timeout:35000,maxBuffer:8*1024*1024}));
const main=get("git/ref/heads/main").object.sha;
if(main!==sha)throw Error("Main advanced; latest merge must be released instead");
const current=get("git/commits/"+sha);
const checkpointOnly=process.env.GTH_CHECKPOINT_ONLY==="true";
const manual=process.env.GITHUB_EVENT_NAME==="workflow_dispatch"&&!checkpointOnly;
const previewOnly=process.env.GTH_PREVIEW_ONLY==="true";
if(previewOnly&&(!manual||process.env.GITHUB_WORKFLOW_REF!==repo+"/"+protectedPreviewWorkflow+"@refs/heads/main"||process.env.GITHUB_WORKFLOW_SHA!==sha))throw Error("Untrusted protected preview evidence invocation");
const expectedCommit=process.env.GTH_EXPECTED_COMMIT||"";
const expectedPr=process.env.GTH_EXPECTED_PR||"";
if((expectedCommit||expectedPr)&&!previewOnly)throw Error("Unexpected preview target input");
const diff=(from,to)=>execFileSync("git",["diff","--name-only","--no-renames","-z",from,to],{encoding:"utf8"}).split("\0").filter(Boolean);
const commit=manual?resolveApplicationMerge({current,getCommit:id=>get("git/commits/"+id),changedPaths:diff,expectedCommit}):current;
const associated=get("commits/"+commit.sha+"/pulls?per_page=100").filter(p=>p.merged_at&&p.merge_commit_sha===commit.sha);
if(associated.length!==1)throw Error("Expected one exact merged PR; direct pushes are not release candidates");
const pr=get("pulls/"+associated[0].number);
if(expectedPr&&(!/^[1-9][0-9]*$/.test(expectedPr)||String(pr.number)!==expectedPr))throw Error("Expected PR does not match resolved application merge");
pr.headTree=get("git/commits/"+pr.head.sha).tree.sha;
if(pr.changed_files>300)throw Error("Large release requires explicit review");
const changes=[];
for(let page=1;changes.length<pr.changed_files&&page<=3;page++)changes.push(...get("pulls/"+pr.number+"/files?per_page=100&page="+page));
const files=changes.map(f=>f.filename);
if(changes.some(f=>f.status==="renamed"||f.status==="removed"))throw Error("Rename/deletion requires protected release review");

const runData=get("actions/runs?head_sha="+pr.head.sha+"&event=pull_request&per_page=100");
const checkData=get("commits/"+pr.head.sha+"/check-runs?per_page=100&filter=latest");
if(runData.total_count!==runData.workflow_runs.length||checkData.total_count!==checkData.check_runs.length)throw Error("Incomplete CI inventory");
const risk=verifyMergedEvidence({commit,pr,main:commit.sha,files,runs:runData.workflow_runs,checks:checkData.check_runs,required:["GTH Production Check","Cloudflare OpenNext compatibility build"]});
const plan=impactPlan(files);
console.log("Impact accounting: "+JSON.stringify(plan));
let protectedApproved=false;
if(previewOnly&&risk!=="protected")throw Error("Resolved application is not a protected release");
if(risk==="protected"&&manual&&!previewOnly){
 const result=get("actions/runs?head_sha="+current.sha+"&event=workflow_dispatch&per_page=100");
 if(result.total_count!==result.workflow_runs.length)throw Error("Incomplete preview history");
 const candidates=result.workflow_runs.filter(r=>r.path===protectedPreviewWorkflow&&r.head_sha===current.sha&&r.head_branch==="main").sort((a,b)=>b.id-a.id);
 const run=candidates[0];
 if(!run||run.status!=="completed"||run.conclusion!=="success")throw Error("Run exact reusable protected preview first; no successful current preview");
 const jobs=get("actions/runs/"+run.id+"/jobs?per_page=100");
 if(jobs.total_count!==1||jobs.jobs.length!==1)throw Error("Unexpected protected preview jobs");
 const inventory=get("actions/runs/"+run.id+"/artifacts?per_page=100");
 if(inventory.total_count!==inventory.artifacts.length)throw Error("Incomplete protected artifact inventory");
 const receipts=inventory.artifacts.filter(a=>a.name==="gth-protected-preview-receipt"&&!a.expired);
 if(receipts.length!==1)throw Error("Missing exact protected preview receipt");
 const dir=mkdtempSync(join(tmpdir(),"gth-protected-preview-"));
 try{
   execFileSync("gh",["run","download",String(run.id),"--repo",repo,"--name","gth-protected-preview-receipt","--dir",dir],{timeout:35000,stdio:"pipe"});
   const receipt=JSON.parse(readFileSync(join(dir,"receipt.json"),"utf8"));
   protectedApproved=verifyProtectedPreviewReceipt({pr:pr.number,run,job:jobs.jobs[0],receipt,expectedSource:current.sha,expectedTree:current.tree.sha,expectedTargetCommit:commit.sha});
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log("Exact protected preview receipt verified for PR #"+pr.number);
}

if(checkpointOnly&&risk!=="none")throw Error("Checkpoint-only validation cannot release application changes");
if(!previewOnly&&(risk==="routine"||protectedApproved||checkpointOnly)){
 let receipt={source:process.env.GTH_RELEASE_BASE_SHA,version:process.env.GTH_RELEASE_BASE_VERSION};
 const history=get("actions/workflows/gth-reusable-cloudflare-release.yml/runs?branch=main&status=success&per_page=50");
 for(const run of history.workflow_runs){
   if(run.path!==".github/workflows/gth-reusable-cloudflare-release.yml"||run.head_branch!=="main"||run.conclusion!=="success")continue;
   const artifacts=get("actions/runs/"+run.id+"/artifacts?per_page=100");
   const found=artifacts.artifacts.filter(a=>a.name==="gth-production-release-receipt"&&!a.expired);
   if(!found.length)continue;
   if(found.length!==1)throw Error("Ambiguous prior release receipt");
   const jobs=get("actions/runs/"+run.id+"/jobs?per_page=100");
   if(!jobs.jobs.some(j=>j.name==="deploy"&&j.conclusion==="success"))throw Error("Unverified prior release");
   const dir=mkdtempSync(join(tmpdir(),"gth-release-receipt-"));
   try{
     execFileSync("gh",["run","download",String(run.id),"--repo",repo,"--name","gth-production-release-receipt","--dir",dir],{timeout:35000,stdio:"pipe"});
     receipt=JSON.parse(readFileSync(join(dir,"receipt.json"),"utf8"));
     if(receipt.source!==run.head_sha)throw Error("Receipt source mismatch");
   }finally{rmSync(dir,{recursive:true,force:true});}
   break;
 }
 if(!/^[a-f0-9]{40}$/.test(receipt.source||""))throw Error("Configure a verified initial production checkpoint");
 execFileSync("git",["merge-base","--is-ancestor",receipt.source,commit.parents[0].sha],{stdio:"ignore"});
 const prior=execFileSync("git",["diff","--name-only","--no-renames","-z",receipt.source,checkpointOnly?sha:commit.parents[0].sha],{encoding:"utf8"}).split("\0").filter(Boolean);
 assertReleaseBaseline(receipt,prior);
 appendFileSync(process.env.GITHUB_OUTPUT,"previous_version="+receipt.version+"\n");
 console.log("Verified release baseline source: "+receipt.source);
}
appendFileSync(process.env.GITHUB_OUTPUT,"target_commit="+commit.sha+"\n");
appendFileSync(process.env.GITHUB_OUTPUT,"target_pr="+pr.number+"\n");
appendFileSync(process.env.GITHUB_OUTPUT,"source_tree="+current.tree.sha+"\n");
appendFileSync(process.env.GITHUB_OUTPUT,"risk="+risk+"\n");
appendFileSync(process.env.GITHUB_OUTPUT,"protected_approved="+String(protectedApproved)+"\n");

console.log("Verified merged PR #"+pr.number+"; release classification: "+risk);
