import {execFileSync} from "node:child_process";
import {appendFileSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {verifyMergedEvidence,impactPlan,assertReleaseBaseline,verifyProtectedPreviewReceipt,assertPr309Recovery} from "./release-policy.mjs";
const repo="p13780811-debug/GTH-tour-travels-booking";
const sha=process.env.GITHUB_SHA;
if(process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REF!=="refs/heads/main"||!["push","workflow_dispatch"].includes(process.env.GITHUB_EVENT_NAME))throw Error("Untrusted release invocation");
const get=path=>JSON.parse(execFileSync("gh",["api","repos/"+repo+"/"+path],{encoding:"utf8",timeout:35000,maxBuffer:8*1024*1024}));
const main=get("git/ref/heads/main").object.sha;
if(main!==sha)throw Error("Main advanced; latest merge must be released instead");
const current=get("git/commits/"+sha);
let commit=current;
const recoveryParent="69ab958ff324dcce9bf19327db617ff09528c138";
const isRecovery=current.parents?.length===1&&current.parents[0].sha===recoveryParent;
if(isRecovery){
 if(process.env.GITHUB_EVENT_NAME!=="workflow_dispatch"||process.env.GTH_CHECKPOINT_ONLY==="true")throw Error("PR309 recovery requires explicit production dispatch");
 const candidate=get("git/commits/"+recoveryParent);
 const paths=execFileSync("git",["diff","--name-only","--no-renames","-z",candidate.sha,current.sha],{encoding:"utf8"}).split("\0").filter(Boolean);
 assertPr309Recovery({current,candidate,paths});
 commit=candidate;
 console.log("PR309 recovery: exact previously approved application tree, release controls only");
}
const associated=get("commits/"+commit.sha+"/pulls?per_page=100").filter(p=>p.merged_at&&p.merge_commit_sha===commit.sha);
if(associated.length!==1)throw Error("Expected one exact merged PR; direct pushes are not release candidates");
const pr=get("pulls/"+associated[0].number);
if(isRecovery&&pr.number!==309)throw Error("Recovery PR mismatch");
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
const checkpointOnly=process.env.GTH_CHECKPOINT_ONLY==="true";
let protectedApproved=false;
if(risk==="protected"&&pr.number===309&&!checkpointOnly){
 const path=".github/workflows/cloudflare-pr309-preview.yml";
 const result=get("actions/runs?head_sha="+pr.head.sha+"&event=push&per_page=100");
 if(result.total_count!==result.workflow_runs.length)throw Error("Incomplete preview history");
 const candidates=result.workflow_runs.filter(r=>r.path===path&&r.head_sha===pr.head.sha&&r.status==="completed"&&r.conclusion==="success");
 if(candidates.length!==1)throw Error("Exact successful protected preview missing");
 const run=candidates[0],jobs=get("actions/runs/"+run.id+"/jobs?per_page=100");
 if(jobs.total_count!==jobs.jobs.length||jobs.jobs.length!==1)throw Error("Unexpected protected preview jobs");
 const inventory=get("actions/runs/"+run.id+"/artifacts?per_page=100");
 const receipts=inventory.artifacts.filter(a=>a.name==="gth-protected-preview-receipt"&&!a.expired);
 if(receipts.length!==1)throw Error("Missing exact protected preview receipt");
 const dir=mkdtempSync(join(tmpdir(),"gth-protected-preview-"));
 try{
   execFileSync("gh",["run","download",String(run.id),"--repo",repo,"--name","gth-protected-preview-receipt","--dir",dir],{timeout:35000,stdio:"pipe"});
   const receipt=JSON.parse(readFileSync(join(dir,"receipt.json"),"utf8"));
   protectedApproved=verifyProtectedPreviewReceipt({pr:pr.number,run,job:jobs.jobs[0],receipt,expectedSource:pr.head.sha,expectedTree:commit.tree.sha,expectedWorkflow:path});
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log("Exact protected preview receipt verified for PR309");
}

if(checkpointOnly&&risk!=="none")throw Error("Checkpoint-only validation cannot release application changes");
if(risk==="routine"||protectedApproved||checkpointOnly){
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
appendFileSync(process.env.GITHUB_OUTPUT,"risk="+risk+"\n");
appendFileSync(process.env.GITHUB_OUTPUT,"protected_approved="+String(protectedApproved)+"\n");

console.log("Verified merged PR #"+pr.number+"; release classification: "+risk);
