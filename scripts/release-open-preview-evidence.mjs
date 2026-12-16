// Trusted main only. A successful CI run is not owner approval.
import {execFileSync} from "node:child_process";
import {appendFileSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {assertExactMerge, classifyRelease, verifyMergedEvidence} from "./release-policy.mjs";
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
     !["push","workflow_dispatch"].includes(env.GITHUB_EVENT_NAME)||!sha.test(target||""))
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
if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href)main();
