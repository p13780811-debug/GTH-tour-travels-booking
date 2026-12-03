import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";

// Metadata only: no provider calls, production credentials, DB writes or deployment.
export const requiredWorkflows=Object.freeze([
 "gth-homepage-v13-check.yml","gth-consolidation-gates.yml",
 "link-sentinel.yml","media-sentinel.yml","data-identity-sentinel.yml","supabase-sentinel.yml",
 "cloudflare-build-probe.yml","gth-app-unified-journey-qa.yml",
 "gth-tender-portal-upgrade.yml","stadium-ticket-qa.yml","gth-hybrid-real-estate.yml",
 "gth-enquiry-source-qa.yml","gth-daily-seo-health.yml","gth-ecosystem-daily-smoke.yml",
 "task08-cross-pillar-acceptance.yml"
].map(name=>".github/workflows/"+name));
const shaPattern=/^[0-9a-f]{40}$/;
const allowedSkips=new Set(["repair","maharera-authorized-daily-ingestion","Supabase Preview","verify-release-evidence"]);
const ok=item=>item?.status==="completed"&&item?.conclusion==="success";
const pathOf=run=>String(run.path||"").split("@")[0];
function demand(condition,code){if(!condition)throw Error(code);}
function latest(a,b){return Number(a.run_number)-Number(b.run_number)||Number(a.run_attempt)-Number(b.run_attempt)||Number(a.id)-Number(b.id);}
export function verifyCandidate({sha,checks,runs,prNumber}){
 demand(shaPattern.test(sha),"invalid_candidate_sha");
 demand(Array.isArray(checks)&&checks.length>0,"missing_checks");
 demand(checks.every(c=>c.head_sha===sha),"check_sha_mismatch");
 demand(checks.every(c=>ok(c)||(c.status==="completed"&&c.conclusion==="skipped"&&allowedSkips.has(c.name))),"non_green_or_unexpected_skip");
 const rows=[];
 for(const path of requiredWorkflows){
  const matches=runs.filter(r=>pathOf(r)===path&&r.head_sha===sha&&r.event==="pull_request"&&(!r.pull_requests?.length||r.pull_requests.some(p=>p.number===prNumber))).sort(latest);
  demand(matches.length>0,"missing_workflow:"+path);
  demand(ok(matches.at(-1)),"workflow_not_green:"+path);
  rows.push({path,run_id:matches.at(-1).id});
 }
 const passed=checks.filter(ok).length;
 demand(passed>0,"no_active_checks");
 return {candidate_sha:sha,passed,skipped:checks.length-passed,workflow_count:rows.length,workflows:rows};
}
export function verifyRelease({pr,sha,releaseSha,run,jobs,comparison}){
 demand(shaPattern.test(sha)&&shaPattern.test(releaseSha),"invalid_release_sha");
 demand(pr.merged===true&&pr.head?.sha===sha&&pr.base?.ref==="main"&&shaPattern.test(pr.merge_commit_sha),"unverified_merge");
 demand(run.head_sha===releaseSha&&run.head_branch==="main"&&pathOf(run)===".github/workflows/cloudflare-pr284-release.yml"&&ok(run),"unverified_release_run");
 if(pr.merge_commit_sha!==releaseSha){
  demand(comparison?.merge_base_commit?.sha===pr.merge_commit_sha&&comparison.behind_by===0&&comparison.status==="ahead"&&Array.isArray(comparison.files)&&comparison.files.length>0&&comparison.files.length<300,"unverified_release_ancestry");
  demand(comparison.files.every(f=>f.filename===".github/workflows/cloudflare-pr284-release.yml"&&f.status==="modified"),"release_tree_drift");
 }
 const deploy=jobs.filter(j=>j.name==="deploy"),post=jobs.filter(j=>j.name==="post-deployment-verification");
 demand(deploy.length===1&&post.length===1&&jobs.every(ok),"release_jobs_not_green");
 for(const [job,step] of [[deploy[0],"Deploy approved merged application to existing public Worker"],[post[0],"Reconfirm exact active version after live audits"]]){
  demand(job.steps?.some(s=>s.name===step&&ok(s)),"missing_release_step");
 }
 return {merge_sha:pr.merge_commit_sha,release_sha:releaseSha,release_run_id:run.id,guarded_release_evidence:"passed_at_run_time",current_active_version:"not_checked"};
}
const repo="p13780811-debug/GTH-tour-travels-booking";
function api(endpoint,paged=false){
 try{
  const raw=execFileSync("gh",["api",...(paged?["--paginate","--slurp"]:[]),"repos/"+repo+"/"+endpoint],{encoding:"utf8",timeout:30000,maxBuffer:24*1024*1024,stdio:["ignore","pipe","pipe"]});
  return JSON.parse(raw);
 }catch{throw Error("github_evidence_unavailable");}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [number,sha,releaseSha,runId]=process.argv.slice(2);
  demand(/^\d{1,10}$/.test(number||"")&&/^\d{1,20}$/.test(runId||"")&&shaPattern.test(sha||"")&&shaPattern.test(releaseSha||""),"invalid_arguments");
  const pr=api("pulls/"+number);
  const checks=api("commits/"+sha+"/check-runs?per_page=100",true).flatMap(p=>p.check_runs);
  const runs=api("actions/runs?head_sha="+sha+"&event=pull_request&per_page=100",true).flatMap(p=>p.workflow_runs);
  const candidate=verifyCandidate({sha,checks,runs,prNumber:Number(number)});
  const run=api("actions/runs/"+runId);
  const jobs=api("actions/runs/"+runId+"/attempts/"+run.run_attempt+"/jobs?per_page=100",true).flatMap(p=>p.jobs);
  const comparison=pr.merge_commit_sha===releaseSha?null:api("compare/"+pr.merge_commit_sha+"..."+releaseSha+"?per_page=100");
  console.log(JSON.stringify({candidate,release:verifyRelease({pr,sha,releaseSha,run,jobs,comparison})},null,2));
 }catch(error){console.error("TASK08 HOLD: "+(error instanceof Error&&/^[a-z0-9_:.\/-]+$/i.test(error.message)?error.message:"evidence_validation_failed"));process.exitCode=1;}
}
