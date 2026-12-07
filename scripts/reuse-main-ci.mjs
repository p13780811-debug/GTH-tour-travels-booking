// Main-only exact-tree evidence reuse. If proof is unavailable the existing job runs normally.
import {execFileSync} from "node:child_process";
import {assertExactMerge} from "./release-policy.mjs";
const repo="p13780811-debug/GTH-tour-travels-booking",sha=process.env.GITHUB_SHA;
const [workflow,job]=process.argv.slice(2);
if(process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_EVENT_NAME!=="push"||process.env.GITHUB_REF!=="refs/heads/main"||
 !/^\.github\/workflows\/[a-z0-9-]+\.yml$/.test(workflow||"")||!/^[a-z0-9-]+$/.test(job||""))throw Error("No eligible merge evidence");
const get=path=>JSON.parse(execFileSync("gh",["api","repos/"+repo+"/"+path],{encoding:"utf8",timeout:25000,maxBuffer:8*1024*1024}));
const commit=get("git/commits/"+sha),prs=get("commits/"+sha+"/pulls?per_page=100").filter(p=>p.merged_at&&p.merge_commit_sha===sha);
if(prs.length!==1)throw Error("No exact merge");
const pr=get("pulls/"+prs[0].number);
pr.headTree=get("git/commits/"+pr.head.sha).tree.sha;
assertExactMerge({commit,pr,main:sha});
const before=get("contents/"+workflow+"?ref="+commit.parents[0].sha),after=get("contents/"+workflow+"?ref="+sha);
if(before.sha!==after.sha)throw Error("Changed workflow requires fresh verification");
const list=get("actions/runs?head_sha="+pr.head.sha+"&event=pull_request&per_page=100");
if(list.total_count!==list.workflow_runs.length)throw Error("Incomplete evidence");
const candidates=list.workflow_runs.filter(r=>r.path===workflow&&r.head_sha===pr.head.sha&&r.event==="pull_request");
if(candidates.length!==1||candidates[0].conclusion!=="success"||candidates[0].status!=="completed")throw Error("Prior workflow not verified");
const jobs=get("actions/runs/"+candidates[0].id+"/jobs?per_page=100");
if(jobs.total_count!==jobs.jobs.length||jobs.jobs.filter(j=>j.name===job&&j.conclusion==="success"&&j.status==="completed").length!==1)throw Error("Prior job not verified");
console.log("REUSED_EXACT_TREE_CI PR #"+pr.number+" run "+candidates[0].id+" job "+job);
