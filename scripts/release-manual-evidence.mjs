// Owner-only exact-target release, with independent proof of cumulative merged changes.
import {execFileSync} from "node:child_process";
import {appendFileSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {classifyRelease,verifyPRChecks} from "./release-policy.mjs";
const repo="p13780811-debug/GTH-tour-travels-booking",owner=repo.split("/")[0];
const releasePath=".github/workflows/gth-reusable-cloudflare-release.yml",previewPath=".github/workflows/cloudflare-open-pr-preview.yml";
const sha=/^[a-f0-9]{40}$/,uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i,id=/^[1-9][0-9]{0,15}$/;
const required=["GTH Production Check","Deep-link sentinel","Cloudflare OpenNext compatibility build"];
const schemaPath=p=>/(^|\/)(?:supabase|migrations)(\/|$)/i.test(p);
const skipped=new Set(["repair","maharera-authorized-daily-ingestion","Supabase Preview","preview","verify-preview-unchanged","GTH PRO Browser QA","release-authorization","deploy"]);
function complete(data,key){if(!Array.isArray(data?.[key])||data.total_count!==data[key].length)throw Error("Incomplete "+key+" inventory");return data[key]}
function latest(runs){const m=new Map();for(const r of runs){if(!m.has(r.workflow_id)||m.get(r.workflow_id).id<r.id)m.set(r.workflow_id,r)}return [...m.values()]}
export function assertInvocation(env,mode){
 if(!["preview","release"].includes(mode)||env.GITHUB_REPOSITORY!==repo||env.GITHUB_REF!=="refs/heads/main"||
    env.GITHUB_EVENT_NAME!=="workflow_dispatch"||env.GITHUB_ACTOR!==owner||env.GITHUB_TRIGGERING_ACTOR!==owner||
    env.GITHUB_WORKFLOW_REF!==repo+"/"+(mode==="preview"?previewPath:releasePath)+"@refs/heads/main"||
    !sha.test(env.GITHUB_SHA||"")||env.GITHUB_WORKFLOW_SHA!==env.GITHUB_SHA||
    !sha.test(env.GTH_MANUAL_TARGET||"")||!id.test(env.GTH_MANUAL_BASELINE_RUN||"")||
    !id.test(env.GITHUB_RUN_ID||"")||env.GTH_MANUAL_AUTO_RELEASE!=="false"||
    (env.GTH_MANUAL_SUPABASE_EXCEPTION&&!id.test(env.GTH_MANUAL_SUPABASE_EXCEPTION))||
    (mode==="release"&&!id.test(env.GTH_MANUAL_PREVIEW_RUN||"")))throw Error("Untrusted or incomplete owner manual release invocation");
}
export function assertMergedTree({commit,pr,headTree}){
 if(!sha.test(commit?.sha||"")||!sha.test(commit?.tree?.sha||"")||!pr?.merged||pr.merge_commit_sha!==commit.sha||
    pr.base?.ref!=="main"||pr.head?.repo?.full_name!==repo||!sha.test(pr.head?.sha||"")||
    pr.merged_by?.login!==owner||!Array.isArray(commit.parents)||![1,2].includes(commit.parents.length)||
    pr.base.sha!==commit.parents[0].sha||(commit.parents.length===2&&commit.parents[1].sha!==pr.head.sha)||
    headTree!==commit.tree.sha)throw Error("Unreviewed merge or exact tree mismatch");
}
export function assertPostMergeChecks({target,checks,runs,exception="",paths,currentRun=""}){
 if(!runs.some(r=>r.name==="GTH Production Check"&&r.head_sha===target&&r.event==="push"&&r.status==="completed"&&r.conclusion==="success"))throw Error("Missing successful post-merge Production Check");
 for(const r of runs){
   if(String(r.id)===currentRun)continue;
   if(r.head_sha!==target||r.status!=="completed")throw Error("Post-merge workflow pending or wrong SHA: "+r.name);
   if(r.conclusion==="success")continue;
   if(r.conclusion==="skipped"&&[releasePath,previewPath].includes(r.path))continue;
   throw Error("Post-merge workflow failed: "+r.name);
 }
 if(!checks.length)throw Error("Missing post-merge checks");
 for(const c of checks){
   if(currentRun&&String(c.details_url||"").startsWith("https://github.com/"+repo+"/actions/runs/"+currentRun+"/job/"))continue;
   if(c.head_sha!==target||c.status!=="completed")throw Error("Post-merge check pending or wrong SHA: "+c.name);
   if(c.conclusion==="success"||c.conclusion==="skipped"&&skipped.has(c.name))continue;
   const fence=String.fromCharCode(96,96,96);
   if(c.conclusion==="failure"&&String(c.id)===exception&&c.name==="Supabase Preview"&&c.app?.name==="Supabase"&&
      (c.output?.summary||"").trim()===fence+"\nRemote migration versions not found in local migrations directory.\n"+fence&&!paths.some(schemaPath))continue;
   throw Error("Post-merge check failed: "+c.name+" ("+c.id+")");
 }
 if(exception&&!checks.some(c=>String(c.id)===exception&&c.conclusion==="failure"&&c.name==="Supabase Preview"))throw Error("Specified migration-history exception not found on target");
}
function verifyRun(run,path,runId,actorRequired=false){
 if(String(run?.id)!==runId||run.path!==path||run.head_branch!=="main"||run.head_repository?.full_name!==repo||
    run.status!=="completed"||run.conclusion!=="success"||(actorRequired&&(run.event!=="workflow_dispatch"||run.actor?.login!==owner||run.triggering_actor?.login!==owner)))throw Error("Untrusted or unsuccessful evidence run: "+runId);
}
function verifyJobs(jobs,names,runId){
 for(const name of names)if(jobs.filter(j=>j.name===name&&String(j.run_id)===runId&&j.status==="completed"&&j.conclusion==="success").length!==1)throw Error("Missing successful evidence job: "+name);
}
export function assertManualReceipt(receipt,expected){
 for(const [key,value] of Object.entries(expected))if(receipt?.[key]!==value)throw Error("Manual preview receipt mismatch: "+key);
 if(!uuid.test(receipt.version||""))throw Error("Invalid protected preview Worker version");
 return receipt.version;
}
export function evaluate({env,mode,get,git,readReceipt}){
 assertInvocation(env,mode);
 const control=env.GITHUB_SHA,target=env.GTH_MANUAL_TARGET,baselineRun=env.GTH_MANUAL_BASELINE_RUN,exception=env.GTH_MANUAL_SUPABASE_EXCEPTION||"";
 if(get("git/ref/heads/main").object.sha!==control||git(["rev-parse","HEAD"]).trim()!==control)throw Error("Trusted main advanced or checkout mismatch");
 const changes=(from,to)=>git(["diff","--name-only","--no-renames","-z",from,to]).split("\0").filter(Boolean);
 function chain(from,to){
   const list=git(["rev-list","--first-parent","--max-count=51",to]).trim().split("\n");
   const i=list.indexOf(from);if(i<0)throw Error("Target or baseline not on bounded first-parent history");
   return list.slice(0,i).reverse();
 }
 function jobList(runId){return complete(get("actions/runs/"+runId+"/jobs?per_page=100"),"jobs")}
 const baseRun=get("actions/runs/"+baselineRun);verifyRun(baseRun,releasePath,baselineRun);
 verifyJobs(jobList(baselineRun),["deploy"],baselineRun);
 const base=readReceipt(baselineRun,"gth-production-release-receipt");
 if(!sha.test(base?.source||"")||!uuid.test(base.version||""))throw Error("Invalid production baseline receipt");
 if(base.source!==baseRun.head_sha){
   if(base.control!==baseRun.head_sha||base.run!==baselineRun||classifyRelease(changes(base.source,base.control))!=="none")throw Error("Baseline receipt source mismatch");
   chain(base.source,base.control);
 }
 const runtimeChain=chain(base.source,target),controlChain=chain(target,control),delta=changes(base.source,target);
 if(!runtimeChain.length||classifyRelease(delta)==="none")throw Error("No unreleased application changes");
 if(classifyRelease(changes(target,control))!=="none")throw Error("Application changes after pinned target");
 if(delta.some(schemaPath))throw Error("Manual release does not authorize schema or migration changes");
 let targetPr=0;
 for(const commitSha of [...runtimeChain,...controlChain]){
   const commit=get("git/commits/"+commitSha);
   const associated=get("commits/"+commitSha+"/pulls?per_page=100");
   if(!Array.isArray(associated)||associated.length>=100)throw Error("Incomplete associated PR inventory");
   const matches=associated.filter(p=>p.merged_at&&p.merge_commit_sha===commitSha);
   if(matches.length!==1)throw Error("Expected one owner-merged PR: "+commitSha);
   const pr=get("pulls/"+matches[0].number);
   assertMergedTree({commit,pr,headTree:get("git/commits/"+pr.head.sha).tree.sha});
   const changed=changes(commit.parents[0].sha,commitSha);
   if(changed.some(schemaPath))throw Error("Migration changes in release history");
   if(controlChain.includes(commitSha)&&classifyRelease(changed)!=="none")throw Error("Runtime change in control history");
   const runs=latest(complete(get("actions/runs?head_sha="+pr.head.sha+"&event=pull_request&per_page=100"),"workflow_runs"));
   const checks=complete(get("commits/"+pr.head.sha+"/check-runs?per_page=100&filter=latest"),"check_runs");
   verifyPRChecks({head:pr.head.sha,runs,checks,required});
   if(runtimeChain.includes(commitSha)&&classifyRelease(changed)!=="none")targetPr=pr.number;
 }
 if(!targetPr)throw Error("No reviewed application merge");
 function post(shaValue,exceptionValue){
   const checks=complete(get("commits/"+shaValue+"/check-runs?per_page=100&filter=latest"),"check_runs");
   const runs=complete(get("actions/runs?head_sha="+shaValue+"&per_page=100"),"workflow_runs");
   assertPostMergeChecks({target:shaValue,checks,runs,exception:exceptionValue,paths:delta,currentRun:env.GITHUB_RUN_ID});
 }
 post(target,exception);
 if(control!==target)post(control,"");
 const tree=get("git/commits/"+target).tree.sha;
 if(!sha.test(tree||""))throw Error("Invalid pinned source tree");
 const result={target_sha:target,target_pr:targetPr,target_tree:tree,baseline_source:base.source,baseline_version:base.version,baseline_run:baselineRun,exception,control_sha:control};
 if(mode==="release"){
   const previewRun=env.GTH_MANUAL_PREVIEW_RUN,run=get("actions/runs/"+previewRun);
   verifyRun(run,previewPath,previewRun,true);
   if(run.head_sha!==control)throw Error("Preview was not run by current trusted main");
   verifyJobs(jobList(previewRun),["preview","GTH PRO Browser QA","verify-preview-unchanged"],previewRun);
   const receipt=readReceipt(previewRun,"gth-manual-preview-receipt-"+target);
   result.preview_version=assertManualReceipt(receipt,{mode:"manual",target,tree,control,baselineSource:base.source,baselineVersion:base.version,baselineRun,exception,pr:targetPr,run:previewRun,scope:"core"});
   result.authorized="true";
 }
 return result;
}
export function main(env=process.env,mode=process.argv[2]){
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
if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href)main();
