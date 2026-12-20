// Trusted main only. A successful CI run is not owner approval.
import {execFileSync} from "node:child_process";
import {appendFileSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import reviewedQaRecovery from "../docs/release-reviewed-qa-recovery.json" with {type:"json"};
import {assertExactMerge, classifyRelease, verifyMergedEvidence, verifyPRChecks, assertOwnerMergedTree} from "./release-policy.mjs";
const repo="p13780811-debug/GTH-tour-travels-booking";
const sha=/^[a-f0-9]{40}$/;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const path=".github/workflows/cloudflare-open-pr-preview.yml";
export function assertOwnerPreview({commit,pr,run,jobs,receipt}){
  assertExactMerge({commit,pr,main:commit.sha});
  if(pr.merged_by?.login!==repo.split("/")[0])throw Error("Explicit repository owner merge required");
  if(run.path!==path||run.head_branch!=="main"||!["workflow_run","workflow_dispatch"].includes(run.event)||
     run.status!=="completed"||run.conclusion!=="success"||run.head_sha!==commit.parents[0].sha||
     !Number.isFinite(Date.parse(run.updated_at))||!Number.isFinite(Date.parse(pr.merged_at))||Date.parse(run.updated_at)>Date.parse(pr.merged_at))
    throw Error("Successful trusted preview must precede owner merge on exact base");
  for(const name of ["preview","GTH PRO Browser QA","verify-preview-unchanged"])
    if(jobs.filter(j=>j.name===name&&j.run_id===run.id&&j.status==="completed"&&j.conclusion==="success").length!==1)
      throw Error("Missing successful preview job: "+name);
  if(receipt?.pr!==pr.number||receipt.head!==pr.head.sha||receipt.tree!==commit.tree.sha||
     receipt.control!==run.head_sha||receipt.run!==String(run.id)||!uuid.test(receipt.version||"")||
     !["core","transport"].includes(receipt.scope))throw Error("Exact verified preview receipt mismatch");
  return receipt.version;
}
export function main(env=process.env){
  const target=env.GITHUB_SHA;
  if(env.GITHUB_REPOSITORY!==repo||env.GITHUB_REF!=="refs/heads/main"||
     env.GITHUB_WORKFLOW_REF!==repo+"/.github/workflows/gth-reusable-cloudflare-release.yml@refs/heads/main"||
     env.GITHUB_EVENT_NAME!=="push"||!sha.test(target||""))
    throw Error("Untrusted production authorization");
  const get=p=>JSON.parse(execFileSync("gh",["api","repos/"+repo+"/"+p],{encoding:"utf8",timeout:35000,maxBuffer:8*1024*1024}));
  if(get("git/ref/heads/main").object.sha!==target)throw Error("Main advanced");
  const commit=get("git/commits/"+target);
  const candidates=get("commits/"+target+"/pulls?per_page=100").filter(p=>p.merged_at&&p.merge_commit_sha===target);
  if(candidates.length!==1)throw Error("Expected exact owner-merged PR; no direct-push release");
  const pr=get("pulls/"+candidates[0].number);
  pr.headTree=get("git/commits/"+pr.head.sha).tree.sha;
  if(pr.changed_files>300)throw Error("Large release requires explicit review");
  const files=[];
  for(let page=1;files.length<pr.changed_files&&page<=3;page++)files.push(...get("pulls/"+pr.number+"/files?per_page=100&page="+page));
  if(files.length!==pr.changed_files)throw Error("Incomplete change inventory");
  const changed=files.flatMap(f=>f.previous_filename?[f.filename,f.previous_filename]:[f.filename]);
  if(classifyRelease(changed)==="none"){
    appendFileSync(env.GITHUB_OUTPUT,"authorized=false\n");
    console.log("Release-control-only change: no production build or upload");
    return;
  }
  assertExactMerge({commit,pr,main:target});
  if(pr.merged_by?.login!==repo.split("/")[0])throw Error("Explicit repository owner merge required");
  const data=get("actions/runs?head_sha="+pr.head.sha+"&event=pull_request&per_page=100");
  const checks=get("commits/"+pr.head.sha+"/check-runs?per_page=100&filter=latest");
  if(data.total_count!==data.workflow_runs.length||checks.total_count!==checks.check_runs.length)throw Error("Incomplete PR CI inventory");
  const latest=new Map();
  for(const run of data.workflow_runs)if(!latest.has(run.workflow_id)||latest.get(run.workflow_id).id<run.id)latest.set(run.workflow_id,run);
  verifyMergedEvidence({commit,pr,main:target,files:files.map(f=>f.filename),runs:[...latest.values()],checks:checks.check_runs,required:["GTH Production Check","Deep-link sentinel","Cloudflare OpenNext compatibility build"]});
  const history=get("actions/workflows/cloudflare-open-pr-preview.yml/runs?branch=main&status=success&per_page=100");
  const name="gth-open-pr-preview-receipt-"+pr.head.sha;
  for(const run of history.workflow_runs){
    if(run.head_sha!==commit.parents[0].sha||run.path!==path||Date.parse(run.updated_at)>Date.parse(pr.merged_at))continue;
    const artifacts=get("actions/runs/"+run.id+"/artifacts?per_page=100");
    const matching=artifacts.artifacts.filter(a=>a.name===name&&!a.expired);
    if(matching.length===0)continue;
    if(matching.length!==1)throw Error("Ambiguous preview receipt");
    const data=get("actions/runs/"+run.id+"/jobs?per_page=100");
    if(data.total_count!==data.jobs.length)throw Error("Incomplete preview jobs");
    const dir=mkdtempSync(join(tmpdir(),"gth-preview-receipt-"));
    let version;
    try{
      execFileSync("gh",["run","download",String(run.id),"--repo",repo,"--name",name,"--dir",dir],{timeout:35000,stdio:"pipe"});
      version=assertOwnerPreview({commit,pr,run,jobs:data.jobs,receipt:JSON.parse(readFileSync(join(dir,"receipt.json"),"utf8"))});
    }finally{rmSync(dir,{recursive:true,force:true});}
    appendFileSync(env.GITHUB_OUTPUT,"authorized=true\npreview_version="+version+"\n");
    console.log("Owner merge and exact successful protected preview verified for PR #"+pr.number);
    return;
  }
  throw Error("No exact successful protected preview before owner merge; production untouched");
}

// Explicit owner-only manual proof, independent from automatic release authorization.
const owner=repo.split("/")[0],releasePath=".github/workflows/gth-reusable-cloudflare-release.yml",legacyPreviewPath=path;
const id=/^[1-9][0-9]{0,15}$/;
const required=["GTH Production Check","Deep-link sentinel","Cloudflare OpenNext compatibility build"];
const schemaPath=p=>/(^|\/)(?:supabase|migrations)(\/|$)/i.test(p);
// PR #392 recorded an already-applied access restriction. Only its immediate
// removal can cancel that historical path. The net schema diff must still be empty.
const registryMerge="a001445f2fd47fa51f022126106b5b2357f46467";
const registryParent="d21620da8b7ce992755ba903b1cd65ef188ea059";
const registryFile="supabase/migrations/20261220184625_restrict_registry_contact_columns.sql";
export function isRegistryReceiptPair({chain,index,parent,paths,git}){
 const first=chain.indexOf(registryMerge);
 if(first<0||!chain[first+1]||(index!==first&&index!==first+1))return false;
 if(parent!==(index===first?registryParent:registryMerge))return false;
 const schema=paths.filter(schemaPath);
 if(schema.length!==1||schema[0]!==registryFile)return false;
 const entry=ref=>git(["ls-tree",ref,"--",registryFile]).trim();
 return entry(registryParent)===""&&
  entry(registryMerge)==="100644 blob 91ac0b103288a65ca81311f63e8c63d624943b33\t"+registryFile&&
  entry(chain[first+1])==="";
}
const skipped=new Set(["repair","maharera-authorized-daily-ingestion","Supabase Preview"]);
function complete(data,key){if(!Array.isArray(data?.[key])||data.total_count!==data[key].length)throw Error("Incomplete "+key+" inventory");return data[key]}
function latest(runs){const m=new Map();for(const r of runs){if(!m.has(r.workflow_id)||m.get(r.workflow_id).id<r.id)m.set(r.workflow_id,r)}return [...m.values()]}
function exceptionIds(value=""){
 if(value==="")return [];
 if(typeof value!=="string")throw Error("Invalid Supabase check IDs");
 const ids=value.split(",");
 if(ids.some(v=>!id.test(v)||!Number.isSafeInteger(Number(v)))||new Set(ids).size!==ids.length)
   throw Error("Invalid Supabase check IDs");
 return ids;
}
export function assertInvocation(env,mode){
 exceptionIds(env.GTH_MANUAL_SUPABASE_EXCEPTION);
 if(mode!=="release"||env.GITHUB_REPOSITORY!==repo||env.GITHUB_REF!=="refs/heads/main"||
    env.GITHUB_EVENT_NAME!=="workflow_dispatch"||env.GITHUB_ACTOR!==owner||env.GITHUB_TRIGGERING_ACTOR!==owner||
    env.GITHUB_WORKFLOW_REF!==repo+"/"+releasePath+"@refs/heads/main"||
    !sha.test(env.GITHUB_SHA||"")||env.GITHUB_WORKFLOW_SHA!==env.GITHUB_SHA||
    !sha.test(env.GTH_MANUAL_TARGET||env.GITHUB_SHA||"")||(env.GTH_MANUAL_BASELINE_RUN&&!id.test(env.GTH_MANUAL_BASELINE_RUN))||
    !id.test(env.GITHUB_RUN_ID||""))throw Error("Untrusted or incomplete owner manual release invocation");
}
export function assertPostMergeChecks({target,checks,runs,exception="",paths,currentRun=""}){
 const unused=new Set(exceptionIds(exception));
 for(const name of ["GTH Production Check","GTH Hybrid Real Estate Security"]){
 if(!runs.some(r=>r.name===name&&r.head_sha===target&&r.event==="push"&&r.status==="completed"&&r.conclusion==="success"))throw Error("Missing successful post-merge "+name);
 }
 const scheduledJobs=runs.filter(r=>r.event==="schedule"&&Number.isSafeInteger(r.id)).map(r=>"https://github.com/"+repo+"/actions/runs/"+r.id+"/job/");
 const operations=new Set();
 for(const r of runs){
   if(r.head_sha!==target)throw Error("Post-merge workflow wrong SHA: "+r.name);
   if(r.event==="schedule")continue;
   // Deployment attempts are not application CI. The production baseline
   // is independently verified with successful deploy job and exact source.
   if([releasePath,legacyPreviewPath].includes(r.path)&&(String(r.id)===currentRun||r.event==="workflow_dispatch"||r.event==="workflow_run"||r.conclusion==="skipped")){
     operations.add(String(r.id));continue;
   }
   if(r.status!=="completed"||r.conclusion!=="success")throw Error("Post-merge workflow failed or pending: "+r.name);
 }
 if(!checks.length)throw Error("Missing post-merge checks");
 for(const c of checks){
   if(c.head_sha!==target)throw Error("Post-merge check wrong SHA: "+c.name);
   if(scheduledJobs.some(url=>c.details_url?.startsWith(url)))continue;
   if([...operations].some(id=>String(c.details_url||"").startsWith("https://github.com/"+repo+"/actions/runs/"+id+"/job/")))continue;
   if(c.status!=="completed")throw Error("Post-merge check pending: "+c.name);
   if(c.conclusion==="success"||c.conclusion==="skipped"&&skipped.has(c.name))continue;
   const fence=String.fromCharCode(96,96,96);
   if(c.conclusion==="failure"&&Number.isSafeInteger(c.id)&&unused.has(String(c.id))&&c.name==="Supabase Preview"&&c.app?.name==="Supabase"&&
      (c.output?.summary||"").trim()===fence+"\nRemote migration versions not found in local migrations directory.\n"+fence&&!paths.some(schemaPath)){
     unused.delete(String(c.id));
     continue;
   }
   throw Error("Post-merge check failed: "+c.name+" ("+c.id+")");
 }
 if(unused.size)throw Error("Specified migration-history exception not found on checked SHA");
}
function verifyRun(run,path,runId){
 if(String(run?.id)!==runId||run.path!==path||run.head_branch!=="main"||run.head_repository?.full_name!==repo||
    run.status!=="completed"||run.conclusion!=="success"||!["workflow_dispatch","push"].includes(run.event))throw Error("Untrusted or unsuccessful evidence run: "+runId);
}
function verifyJobs(jobs,names,runId){
 for(const name of names)if(jobs.filter(j=>j.name===name&&String(j.run_id)===runId&&j.status==="completed"&&j.conclusion==="success").length!==1)throw Error("Missing successful evidence job: "+name);
}
// One owner-reviewed historical QA change, not permission for future direct pushes.
// The immediately following owner-merged PR must replace the QA file, match
// the reviewed tree exactly, and pass the normal full PR evidence below.
const recoverableQaFile="scripts/qa-trip-affiliate-widgets.mjs";
export function evaluate({env,mode,get,git,readReceipt,qaRecovery=reviewedQaRecovery}){
 assertInvocation(env,mode);
 const control=env.GITHUB_SHA,target=env.GTH_MANUAL_TARGET||control,exception=env.GTH_MANUAL_SUPABASE_EXCEPTION||"";
 if(get("git/ref/heads/main").object.sha!==control||git(["rev-parse","HEAD"]).trim()!==control)throw Error("Trusted main advanced or checkout mismatch");
 const changes=(from,to)=>git(["diff","--name-only","--no-renames","-z",from,to]).split("\0").filter(Boolean);
 function chain(from,to){
   const list=git(["rev-list","--first-parent","--max-count=51",to]).trim().split("\n");
   const i=list.indexOf(from);if(i<0)throw Error("Target or baseline not on bounded first-parent history");
   return list.slice(0,i).reverse();
 }
 function jobList(runId){return complete(get("actions/runs/"+runId+"/jobs?per_page=100"),"jobs")}
 // The newest successful public deployment supplies the baseline by default.
 // Fail closed if its receipt is missing rather than falling back to stale proof.
 let baselineRun=env.GTH_MANUAL_BASELINE_RUN||"";
 if(!baselineRun){
   const history=get("actions/workflows/gth-reusable-cloudflare-release.yml/runs?branch=main&status=success&per_page=100");
   const candidates=complete(history,"workflow_runs").filter(r=>r.path===releasePath&&r.head_branch==="main"&&r.status==="completed"&&r.conclusion==="success").sort((a,b)=>b.id-a.id);
   for(const run of candidates){
     const runId=String(run.id);
     if(!id.test(runId))throw Error("Invalid release history run ID");
     verifyRun(run,releasePath,runId);
     const deploy=jobList(runId).filter(j=>j.name==="deploy"&&String(j.run_id)===runId&&j.status==="completed"&&j.conclusion==="success");
     if(deploy.length>1)throw Error("Ambiguous successful deployment");
     if(deploy.length===1){baselineRun=runId;break;}
   }
   if(!baselineRun)throw Error("No verified successful production deployment in release history");
 }
 const baseRun=get("actions/runs/"+baselineRun);verifyRun(baseRun,releasePath,baselineRun);
 verifyJobs(jobList(baselineRun),["deploy"],baselineRun);
 const base=readReceipt(baselineRun,"gth-production-release-receipt");
 if(!sha.test(base?.source||"")||!uuid.test(base.version||""))throw Error("Invalid production baseline receipt");
 if(base.source!==baseRun.head_sha){
   if(base.control!==baseRun.head_sha||base.run!==baselineRun||classifyRelease(changes(base.source,base.control))!=="none")throw Error("Baseline receipt source mismatch");
   chain(base.source,base.control);
 }
 const runtimeChain=chain(base.source,target),controlChain=chain(target,control),delta=changes(base.source,target);
 const mainAncestors=new Set([base.source,...runtimeChain,...controlChain]);
 if(!runtimeChain.length||classifyRelease(delta)==="none")throw Error("No unreleased application changes");
 if(classifyRelease(changes(target,control))!=="none")throw Error("Application changes after pinned target");
 if(delta.some(schemaPath))throw Error("Manual release does not authorize schema or migration changes");
 let targetPr=0;
 const releaseChain=[...runtimeChain,...controlChain];
 let recoveredQa="";
 for(const [index,commitSha] of releaseChain.entries()){
   const commit=get("git/commits/"+commitSha);
   const associated=get("commits/"+commitSha+"/pulls?per_page=100");
   if(!Array.isArray(associated)||associated.length>=100)throw Error("Incomplete associated PR inventory");
   const matches=associated.filter(p=>p.merged_at&&p.merge_commit_sha===commitSha);
   if(matches.length===0&&commitSha===qaRecovery?.commit&&runtimeChain.includes(commitSha)&&
      runtimeChain.includes(qaRecovery.reviewedMerge)&&releaseChain[index+1]===qaRecovery.reviewedMerge&&
      commit?.sha===commitSha&&commit.parents?.length===1&&commit.parents[0].sha===qaRecovery.parent){
     const changed=changes(qaRecovery.parent,commitSha);
     if(changed.length!==1||changed[0]!==recoverableQaFile)throw Error("Historical QA recovery file scope mismatch");
     const direct=get("commits/"+commitSha);
     if(direct?.sha!==commitSha||direct.author?.login!==owner||direct.commit?.verification?.verified!==true)
       throw Error("Historical QA recovery requires signed owner evidence");
     recoveredQa=commitSha;
     continue;
   }
   if(matches.length!==1)throw Error("Expected one owner-merged PR: "+commitSha);
   const pr=get("pulls/"+matches[0].number);
   const headTree=get("git/commits/"+pr.head.sha).tree.sha;
   assertOwnerMergedTree({commit,pr,headTree,mainAncestors});
   const changed=changes(commit.parents[0].sha,commitSha);
   if(recoveredQa&&commitSha===qaRecovery.reviewedMerge&&
      (commit.parents[0].sha!==recoveredQa||pr.base.sha!==recoveredQa||headTree!==commit.tree.sha||!changed.includes(recoverableQaFile)))
     throw Error("Historical QA recovery requires the exact reviewed replacement");
   if(changed.some(schemaPath)&&!isRegistryReceiptPair({
     chain:runtimeChain,index,parent:commit.parents[0].sha,paths:changed,git
   }))throw Error("Migration changes in release history");
   if(controlChain.includes(commitSha)&&classifyRelease(changed)!=="none")throw Error("Runtime change in control history");
   const runs=latest(complete(get("actions/runs?head_sha="+pr.head.sha+"&event=pull_request&per_page=100"),"workflow_runs"));
   const checks=complete(get("commits/"+pr.head.sha+"/check-runs?per_page=100&filter=latest"),"check_runs");
   const requiredForPR=classifyRelease(changed)==="none"?required.filter(name=>name!=="Cloudflare OpenNext compatibility build"):required;
   verifyPRChecks({head:pr.head.sha,runs,checks,required:requiredForPR});
   if(runtimeChain.includes(commitSha)&&classifyRelease(changed)!=="none")targetPr=pr.number;
 }
 if(!targetPr)throw Error("No reviewed application merge");
 const remaining=new Set(exceptionIds(exception));
 function post(shaValue){
   const checks=complete(get("commits/"+shaValue+"/check-runs?per_page=100&filter=latest"),"check_runs");
   const runs=complete(get("actions/runs?head_sha="+shaValue+"&per_page=100"),"workflow_runs");
   const matches=[...remaining].filter(key=>checks.some(c=>String(c.id)===key));
   assertPostMergeChecks({target:shaValue,checks,runs,exception:matches.join(","),paths:delta,currentRun:env.GITHUB_RUN_ID});
   for(const key of matches)remaining.delete(key);
 }
 post(target);
 if(control!==target)post(control);
 if(remaining.size)throw Error("Specified migration-history exception not found on target or control");
 const tree=get("git/commits/"+target).tree.sha;
 if(!sha.test(tree||""))throw Error("Invalid pinned source tree");
 const result={authorized:"true",target_sha:target,target_pr:targetPr,target_tree:tree,baseline_source:base.source,baseline_version:base.version,baseline_run:baselineRun,exception,control_sha:control};
 return result;
}
export function manualMain(env=process.env,mode=process.argv[2]){
 const get=p=>JSON.parse(execFileSync("gh",["api","repos/"+repo+"/"+p],{encoding:"utf8",timeout:35000,maxBuffer:8*1024*1024}));
 const git=args=>execFileSync("git",args,{encoding:"utf8",timeout:35000,maxBuffer:8*1024*1024});
 function readReceipt(run,name){
   const artifacts=complete(get("actions/runs/"+run+"/artifacts?per_page=100"),"artifacts");
   if(artifacts.filter(a=>a.name===name&&!a.expired).length!==1)throw Error("Missing or ambiguous verified artifact: "+name);
   const dir=mkdtempSync(join(tmpdir(),"gth-manual-evidence-"));
   try{execFileSync("gh",["run","download",run,"--repo",repo,"--name",name,"--dir",dir],{timeout:35000,stdio:"pipe"});return JSON.parse(readFileSync(join(dir,"receipt.json"),"utf8"))}
   finally{rmSync(dir,{recursive:true,force:true})}
 }
 const result=evaluate({env,mode,get,git,readReceipt});
 for(const [k,v] of Object.entries(result))appendFileSync(env.GITHUB_OUTPUT,k+"="+v+"\n");
 console.log("Exact owner-approved "+mode+" source "+result.target_sha+"; baseline "+result.baseline_source+"; latest application PR #"+result.target_pr);
}


if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href){
  if(process.argv.length===2)main();
  else manualMain();
}

