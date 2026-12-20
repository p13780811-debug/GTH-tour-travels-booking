import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {assertOwnerPreview,isRegistryReceiptPair} from "../scripts/release-open-preview-evidence.mjs";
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
const retry=runInNewContext(helper+"\nreadInventoryJson");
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

import {assertInvocation,assertPostMergeChecks,evaluate} from "../scripts/release-open-preview-evidence.mjs";
import {assertOwnerMergedTree} from "../scripts/release-policy.mjs";
{
const repo="p13780811-debug/GTH-tour-travels-booking",owner=repo.split("/")[0],a="a".repeat(40),b="b".repeat(40),c="c".repeat(40),t="d".repeat(40),version="12345678-1234-1234-1234-123456789abc";
const env=()=>({GITHUB_REPOSITORY:repo,GITHUB_REF:"refs/heads/main",GITHUB_EVENT_NAME:"workflow_dispatch",GITHUB_ACTOR:owner,GITHUB_TRIGGERING_ACTOR:owner,GITHUB_WORKFLOW_REF:repo+"/.github/workflows/gth-reusable-cloudflare-release.yml@refs/heads/main",GITHUB_SHA:a,GITHUB_WORKFLOW_SHA:a,GTH_MANUAL_TARGET:b,GTH_MANUAL_BASELINE_RUN:"123",GTH_MANUAL_AUTO_RELEASE:"false",GITHUB_RUN_ID:"789",GTH_MANUAL_SUPABASE_EXCEPTION:""});
test("owner manual dispatch accepts blank target and baseline with auto-release off, no preview required",()=>{
 assert.doesNotThrow(()=>assertInvocation(env(),"release"));
 assert.doesNotThrow(()=>assertInvocation({...env(),GTH_MANUAL_TARGET:"",GTH_MANUAL_BASELINE_RUN:""},"release"));
 assert.throws(()=>assertInvocation({...env(),GITHUB_ACTOR:"other",GTH_MANUAL_AUTO_RELEASE:"true"},"release"));
 for(const [k,v] of [["GITHUB_ACTOR","other"],["GITHUB_TRIGGERING_ACTOR","other"],["GITHUB_EVENT_NAME","push"],["GTH_MANUAL_TARGET","main"],["GITHUB_WORKFLOW_SHA",b],["GITHUB_REF","refs/heads/other"],["GTH_MANUAL_SUPABASE_EXCEPTION","invalid"]]){
  assert.throws(()=>assertInvocation({...env(),[k]:v},"release"));
 }
});
const merge=()=>({commit:{sha:a,tree:{sha:t},parents:[{sha:c}]},pr:{merged:true,merge_commit_sha:a,base:{ref:"main",sha:c},head:{sha:b,repo:{full_name:repo}},merged_by:{login:owner}},headTree:t,mainAncestors:new Set([c])});
test("owner squash commits require exact reviewed tree and first-parent ancestry",()=>{
 assert.doesNotThrow(()=>assertOwnerMergedTree(merge()));
 for(const mutate of [x=>x.headTree=b,x=>x.mainAncestors.delete(c),x=>x.pr.merged_by.login="other",x=>x.pr.merged=false,x=>x.pr.head.repo.full_name="other/repo",x=>x.pr.merge_commit_sha=b,x=>x.commit.parents[0].sha=b]){
  const f=merge();mutate(f);assert.throws(()=>assertOwnerMergedTree(f));
 }
});
test("owner two-parent merge accepts base advancement while preserving reviewed parent provenance",()=>{
 const f=merge();
 f.commit.parents.push({sha:b});
 f.commit.tree.sha="e".repeat(40);
 f.pr.base.sha="f".repeat(40);
 assert.doesNotThrow(()=>assertOwnerMergedTree(f));
 for(const mutate of [x=>x.commit.parents[1].sha=c,x=>x.mainAncestors.delete(c),x=>x.pr.merged_by.login="other",x=>x.pr.merged=false,x=>x.pr.merge_commit_sha=b]){
  const invalid=JSON.parse(JSON.stringify(f));invalid.mainAncestors=new Set([c]);mutate(invalid);
  assert.throws(()=>assertOwnerMergedTree(invalid));
 }
});
const post=()=>({target:a,checks:[{name:"static",id:1,head_sha:a,status:"completed",conclusion:"success"}],runs:["GTH Production Check","GTH Hybrid Real Estate Security"].map((name,i)=>({id:i+2,name,head_sha:a,event:"push",status:"completed",conclusion:"success"})),paths:["src/app/page.tsx"]});
test("drift IDs require unique exact positive safe integers and both push gates",()=>{
 for(const v of ["0","01","1,","1,,2",",1","2,2","1, 2","1e3","-2","9007199254740992","2\n"]){
  assert.throws(()=>assertInvocation({...env(),GTH_MANUAL_SUPABASE_EXCEPTION:v},"release"),/Invalid Supabase/);
 }
 for(const index of [0,1]){
  const f=post();
  f.runs[index].event="schedule";
  assert.throws(()=>assertPostMergeChecks(f),/Missing successful post-merge/);
 }
});
test("only exact approved Supabase history drift without migration changes may be excluded",()=>{
 const f=post();f.exception="3";f.checks.push({name:"Supabase Preview",id:3,app:{name:"Supabase"},head_sha:a,status:"completed",conclusion:"failure",output:{summary:String.fromCharCode(96,96,96)+"\nRemote migration versions not found in local migrations directory.\n"+String.fromCharCode(96,96,96)}});
 assert.doesNotThrow(()=>assertPostMergeChecks(f));
 for(const mutate of [x=>x.exception="",x=>x.exception="4",x=>x.paths.push("supabase/migrations/new.sql"),x=>x.checks[1].output.summary="different error",x=>x.checks[1].app.name="other",x=>x.checks[0].conclusion="failure",x=>x.runs[0].conclusion="failure"]){
  const copy=JSON.parse(JSON.stringify(f));mutate(copy);assert.throws(()=>assertPostMergeChecks(copy));
 }
});
test("scheduled post-merge jobs and their checks do not block release, but push failures still do",()=>{
 const f=post(),url="https://github.com/"+repo+"/actions/runs/99/job/";
 f.runs.push({id:99,name:"scheduled audit",head_sha:a,event:"schedule",status:"completed",conclusion:"failure"});
 f.checks.push({name:"scheduled audit",head_sha:a,status:"completed",conclusion:"failure",details_url:url+"1"});
 assert.doesNotThrow(()=>assertPostMergeChecks(f));
 f.runs.push({id:100,name:"push audit",head_sha:a,event:"push",status:"completed",conclusion:"failure"});
 assert.throws(()=>assertPostMergeChecks(f),/Post-merge workflow failed or pending: push audit/);
});
test("owner single-click release verifies cumulative app changes and baseline without any preview evidence",()=>{
 const base="e".repeat(40),app="f".repeat(40),control="1".repeat(40),appHead="2".repeat(40),controlHead="3".repeat(40),appTree="4".repeat(40),controlTree="5".repeat(40);
 const releasePath=".github/workflows/gth-reusable-cloudflare-release.yml";
 const e={...env(),GITHUB_SHA:control,GITHUB_WORKFLOW_SHA:control,GTH_MANUAL_TARGET:app};
 const full=(key,list)=>({[key]:list,total_count:list.length});
 const run=(id,path,head_sha,event="workflow_dispatch",name="evidence")=>({id,path,head_sha,head_branch:"main",head_repository:{full_name:repo},event,name,status:"completed",conclusion:"success",actor:{login:owner},triggering_actor:{login:owner}});
 const jobs=(id,names)=>full("jobs",names.map(name=>({name,run_id:Number(id),status:"completed",conclusion:"success"})));
 const commit=(sha,tree,parent,second)=>({sha,tree:{sha:tree},parents:[{sha:parent},...(second?[{sha:second}]:[])]});
 const pr=(number,sha,parent,head)=>({number,merged:true,merged_at:"2026-12-16",merge_commit_sha:sha,base:{ref:"main",sha:parent},head:{sha:head,repo:{full_name:repo}},merged_by:{login:owner}});
 const appPr=pr(10,app,base,appHead),controlPr=pr(11,control,app,controlHead);
 const commits=new Map([[app,commit(app,appTree,base)],[control,commit(control,controlTree,app,controlHead)],[appHead,{tree:{sha:appTree}}],[controlHead,{tree:{sha:controlTree}}]]);
 const changes=new Map([[base+app,["src/app/page.tsx"]],[app+control,["scripts/release-policy.mjs"]]]);
 const map=new Map([["git/ref/heads/main",{object:{sha:control}}],["actions/runs/123",run(123,releasePath,base)],["actions/runs/123/jobs?per_page=100",jobs("123",["deploy"])],["commits/"+app+"/pulls?per_page=100",[appPr]],["commits/"+control+"/pulls?per_page=100",[controlPr]],["pulls/10",appPr],["pulls/11",controlPr]]);
 for(const [key,c] of commits)map.set("git/commits/"+key,c);
 for(const head of [appHead,controlHead]){
 const names=["GTH Production Check","Deep-link sentinel",...(head===appHead?["Cloudflare OpenNext compatibility build"]:[])];
 const rs=names.map((name,i)=>({...run(i+10,"ci",head,"pull_request",name),workflow_id:i+1}));
  map.set("actions/runs?head_sha="+head+"&event=pull_request&per_page=100",full("workflow_runs",rs));
  map.set("commits/"+head+"/check-runs?per_page=100&filter=latest",full("check_runs",[{name:"build",head_sha:head,status:"completed",conclusion:"success"}]));
 }
 for(const head of [app,control]){
  map.set("actions/runs?head_sha="+head+"&per_page=100",full("workflow_runs",[run(20,"ci",head,"push","GTH Production Check"),run(21,"ci",head,"push","GTH Hybrid Real Estate Security")]));
  map.set("commits/"+head+"/check-runs?per_page=100&filter=latest",full("check_runs",[{name:"build",head_sha:head,status:"completed",conclusion:"success"}]));
 }
 const get=key=>{if(!map.has(key))throw Error("Missing fixture: "+key);return map.get(key)};
 const git=args=>{
  if(args[0]==="rev-parse")return control+"\n";
  if(args[0]==="rev-list")return (args.at(-1)===app?[app,base]:[control,app,base]).join("\n");
  if(args[0]==="diff")return (changes.get(args.at(-2)+args.at(-1))||[]).join("\0");
  throw Error("Unknown git command");
 };
 const readReceipt=(id,name)=>{assert.equal(id,"123");assert.equal(name,"gth-production-release-receipt");return {source:base,version};};
 const args={env:e,mode:"release",get,git,readReceipt};
 const result=evaluate(args);assert.equal(result.authorized,"true");assert.equal(result.target_sha,app);assert.equal(result.target_pr,10);
 const recoveryCommit="6".repeat(40),qaFile="scripts/qa-trip-affiliate-widgets.mjs";
 const direct=commit(recoveryCommit,"7".repeat(40),base);
 const qaProof={sha:recoveryCommit,author:{login:owner},commit:{verification:{verified:true}}};
 const recovery={commit:recoveryCommit,parent:base,reviewedMerge:app};
 map.set("git/commits/"+recoveryCommit,direct);
 map.set("commits/"+recoveryCommit+"/pulls?per_page=100",[]);
 map.set("commits/"+recoveryCommit,qaProof);
 const appCommit=commits.get(app);
 appCommit.parents=[{sha:recoveryCommit},{sha:appHead}];
 appPr.base.sha=recoveryCommit;
 changes.set(base+recoveryCommit,[qaFile]);
 changes.set(recoveryCommit+app,[qaFile,"src/app/page.tsx"]);
 const recoveryArgs={...args,qaRecovery:recovery,git:argv=>{
  if(argv[0]==="rev-list")return args.git(argv).replace(app+"\n",app+"\n"+recoveryCommit+"\n");
  return args.git(argv);
 }};
 assert.throws(()=>evaluate({...recoveryArgs,qaRecovery:null}),/Expected one owner-merged PR/);
 assert.equal(evaluate(recoveryArgs).authorized,"true");
 assert.throws(()=>evaluate({...recoveryArgs,qaRecovery:{...recovery,reviewedMerge:control}}),/Expected one owner-merged PR/);
 assert.throws(()=>evaluate({...recoveryArgs,qaRecovery:{...recovery,parent:control}}),/Expected one owner-merged PR/);
 for(const badFiles of [["src/app/page.tsx"],[qaFile,".github/workflows/ci.yml"],["tests/other.test.mjs"],[]]){
  changes.set(base+recoveryCommit,badFiles);
  assert.throws(()=>evaluate(recoveryArgs),/file scope mismatch/);
 }
 changes.set(base+recoveryCommit,[qaFile]);
 qaProof.author.login="other";assert.throws(()=>evaluate(recoveryArgs),/signed owner evidence/);qaProof.author.login=owner;
 qaProof.commit.verification.verified=false;assert.throws(()=>evaluate(recoveryArgs),/signed owner evidence/);qaProof.commit.verification.verified=true;
 changes.set(recoveryCommit+app,["src/app/page.tsx"]);assert.throws(()=>evaluate(recoveryArgs),/exact reviewed replacement/);changes.set(recoveryCommit+app,[qaFile,"src/app/page.tsx"]);
 appPr.base.sha=base;assert.throws(()=>evaluate(recoveryArgs),/exact reviewed replacement/);appPr.base.sha=recoveryCommit;
 appCommit.tree.sha="8".repeat(40);assert.throws(()=>evaluate(recoveryArgs),/exact reviewed replacement/);appCommit.tree.sha=appTree;
 appPr.merged_by.login="other";assert.throws(()=>evaluate(recoveryArgs),/Unreviewed merge/);appPr.merged_by.login=owner;
 const qaCi=map.get("commits/"+appHead+"/check-runs?per_page=100&filter=latest").check_runs[0];
 qaCi.conclusion="failure";assert.throws(()=>evaluate(recoveryArgs),/failed PR check evidence/);qaCi.conclusion="success";
 const qaPost=map.get("commits/"+app+"/check-runs?per_page=100&filter=latest").check_runs[0];
 qaPost.conclusion="failure";assert.throws(()=>evaluate(recoveryArgs),/Post-merge check failed/);qaPost.conclusion="success";
 // Restore the original ordinary cumulative release fixture.
 appCommit.parents=[{sha:base}];appPr.base.sha=base;
 const appRuns=map.get("actions/runs?head_sha="+appHead+"&event=pull_request&per_page=100").workflow_runs;
 const openNextIndex=appRuns.findIndex(r=>r.name==="Cloudflare OpenNext compatibility build");
 appRuns.splice(openNextIndex,1);
 map.get("actions/runs?head_sha="+appHead+"&event=pull_request&per_page=100").total_count=appRuns.length;
 assert.throws(()=>evaluate(args),/Missing required workflow: Cloudflare OpenNext compatibility build/);
 appRuns.splice(openNextIndex,0,{...run(12,"ci",appHead,"pull_request","Cloudflare OpenNext compatibility build"),workflow_id:3});
 map.get("actions/runs?head_sha="+appHead+"&event=pull_request&per_page=100").total_count=appRuns.length;
 map.set("commits/"+app+"/pulls?per_page=100",[]);
 assert.throws(()=>evaluate(args));
 map.set("commits/"+app+"/pulls?per_page=100",[appPr]);
 const checks=map.get("commits/"+appHead+"/check-runs?per_page=100&filter=latest").check_runs;
 checks[0].conclusion="failure";assert.throws(()=>evaluate(args));checks[0].conclusion="success";
 changes.set(app+control,["src/app/page.tsx"]);assert.throws(()=>evaluate(args));changes.set(app+control,["scripts/release-policy.mjs"]);
 appPr.merged_by.login="other";assert.throws(()=>evaluate(args));appPr.merged_by.login=owner;
 // HEAD itself is control-only but cumulative delta still contains app changes.
 changes.set(base+control,["src/app/page.tsx","scripts/release-policy.mjs"]);
 e.GTH_MANUAL_TARGET="";
 assert.equal(evaluate(args).target_sha,control);
 assert.equal(evaluate(args).target_pr,10);
 assert.equal(evaluate(args).target_tree,controlTree);
 assert.throws(()=>evaluate({...args,readReceipt:()=>null}));
 const historyKey="actions/workflows/gth-reusable-cloudflare-release.yml/runs?branch=main&status=success&per_page=100";
 map.set(historyKey,full("workflow_runs",[run(456,releasePath,control),run(123,releasePath,base)]));
 map.set("actions/runs/456/jobs?per_page=100",full("jobs",[{name:"deploy",run_id:456,status:"completed",conclusion:"skipped"}]));
 e.GTH_MANUAL_BASELINE_RUN="";
 assert.equal(evaluate(args).baseline_run,"123");
 assert.equal(evaluate(args).authorized,"true");
 const targetChecks=map.get("commits/"+app+"/check-runs?per_page=100&filter=latest").check_runs;
 const controlChecks=map.get("commits/"+control+"/check-runs?per_page=100&filter=latest").check_runs;
 const targetCheckInventory=map.get("commits/"+app+"/check-runs?per_page=100&filter=latest");
 const controlCheckInventory=map.get("commits/"+control+"/check-runs?per_page=100&filter=latest");
 const driftSummary="```\nRemote migration versions not found in local migrations directory.\n```";
 targetChecks.push({name:"Supabase Preview",id:201,app:{name:"Supabase"},head_sha:app,status:"completed",conclusion:"failure",output:{summary:driftSummary}});
 controlChecks.push({name:"Supabase Preview",id:202,app:{name:"Supabase"},head_sha:control,status:"completed",conclusion:"failure",output:{summary:driftSummary}});
 targetCheckInventory.total_count=targetChecks.length;
 controlCheckInventory.total_count=controlChecks.length;
 e.GTH_MANUAL_TARGET=app;
 e.GTH_MANUAL_SUPABASE_EXCEPTION="202,201";
 assert.equal(evaluate(args).authorized,"true");
 e.GTH_MANUAL_SUPABASE_EXCEPTION="201,202,203";
 assert.throws(()=>evaluate(args),/not found on target or control/);
 e.GTH_MANUAL_SUPABASE_EXCEPTION="201,202";
 assert.equal(evaluate(args).authorized,"true");
 e.GTH_MANUAL_SUPABASE_EXCEPTION="201,203";
 assert.throws(()=>evaluate(args),/Post-merge check failed: Supabase Preview \(202\)/);
 assert.throws(()=>evaluate({...args,env:{...e,GITHUB_ACTOR:"other"}}));
 assert.throws(()=>evaluate({...args,env:{...e,GTH_MANUAL_TARGET:b}}));

});

}

// Test the actual production operator guard without invoking Cloudflare.
test("manual and automatic production uploads reject oversized or invalid bundles",()=>{
 const operator=readFileSync(new URL("../scripts/cloudflare-release-pr273.mjs",import.meta.url),"utf8");
 const guard=operator.split("// BEGIN release bundle guard\n")[1].split("// END release bundle guard")[0];
 const verify=runInNewContext(guard+"\nassertReleaseBundleSize");
 assert.doesNotThrow(()=>verify(23646.62,4550.65));
 assert.doesNotThrow(()=>verify(23646.62,5119.99));
 for(const size of [5120,5120.01,9000,NaN,Infinity,0,-1])assert.throws(()=>verify(23646.62,size));
 assert.throws(()=>verify(65536,1000));
 const check=operator.indexOf("try { assertReleaseBundleSize(rawKiB,gzipKiB); }");
 assert.ok(check>=0&&check<operator.indexOf('const deploy = spawnSync("./node_modules/.bin/wrangler"'));
});
test("single dispatch workflow keeps push disabled unless explicitly enabled and retains automatic preview",()=>{
 const workflow=readFileSync(new URL("../.github/workflows/gth-reusable-cloudflare-release.yml",import.meta.url),"utf8");
 assert.ok(!workflow.includes("preview_run_id:")&&!workflow.includes("manual-preview:")&&!workflow.includes("inputs.operation"));
 assert.ok(workflow.includes("github.event_name == 'push' && vars.GTH_AUTO_RELEASE_ENABLED == 'true'"));
 assert.ok(workflow.includes("github.event_name == 'workflow_dispatch' && github.actor == github.repository_owner && github.triggering_actor == github.repository_owner"));
 assert.match(workflow,/Confirm owner-reviewed preview version is still active \(automatic release only\)\n        if: github.event_name == 'push'/);
});

test("10021 evidence prints only recognized reasons and bounded Worker frames",()=>{
 const operator=readFileSync(new URL("../scripts/cloudflare-release-pr273.mjs",import.meta.url),"utf8");
 const source=operator.split("// BEGIN 10021 diagnostics\n")[1].split("// END 10021 diagnostics")[0];
 const report=runInNewContext(source+"\nvalidationEvidence");
 const code="[code: 10021]";
 const cpu="Script startup exceeded CPU time limit";
 assert.equal(report(cpu+" [code: 100210]"),"");
 assert.equal(report(cpu+" [code: 10000]"),"");
 assert.equal(report(cpu+" \x1b[31m"+code+"\x1b[0m"),"Cloudflare 10021: "+cpu+"; safe frames: none available");
 assert.equal(report("startup "+code+" private detail\n::warning::hidden\n at private.js:1:2"),
   "Cloudflare 10021: unclassified validation failure; safe frames: none available");
 const trace=[code,"Uncaught TypeError: private binding"," at privateName (/private/path/cloudflare-worker.js:12:345)",
  " at handler.mjs:10:45"," at handler.mjs:10:45"," at index.js:123456789:1",
  " at worker.js:4:3?secret"," at worker.js:7:8"," at index.js:1:2"].join("\r\n");
 assert.equal(report(trace),"Cloudflare 10021: Uncaught TypeError; safe frames: cloudflare-worker.js:12:345, handler.mjs:10:45, worker.js:7:8");
});

test("protected preview runs the same bounded 10021 diagnostic without exposing raw Wrangler output",()=>{
 const stage=readFileSync(new URL("../scripts/cloudflare-stage.mjs",import.meta.url),"utf8");
 const release=readFileSync(new URL("../scripts/cloudflare-release-pr273.mjs",import.meta.url),"utf8");
 const extract=source=>source.split("// BEGIN 10021 diagnostics\n")[1].split("// END 10021 diagnostics")[0];
 assert.equal(extract(stage),extract(release));
 const diagnostics=stage.split("  const diagnostics = ")[1].split("\n  };")[0]+"\n  }";
 const lines=[];
 const report=runInNewContext(extract(stage)+"\n("+diagnostics+")",{console:{log:line=>lines.push(line)}});
 const result={status:1,stdout:"",stderr:"Uncaught TypeError: PRIVATE_SECRET\n at /private/worker.js:12:34\n[code: 10021]"};
 report(result,"Wrangler private deployment");
 assert.equal(lines[0],"Cloudflare 10021: Uncaught TypeError; safe frames: worker.js:12:34");
 assert.match(lines[1],/exit=1;.*Cloudflare codes=10021$/);
 assert.doesNotMatch(lines.join("\n"),/PRIVATE_SECRET|\/private\//);
 lines.length=0;
 report({...result,status:0},"Wrangler dry run");
 assert.equal(lines.length,1);
 assert.match(stage,/if \(deploy\.status !== 0 \|\| !exists\) stop\(/);
});

test("only the exact #392 permission receipt and its immediate removal cancel in release history",()=>{
 const parent="d21620da8b7ce992755ba903b1cd65ef188ea059",merge="a001445f2fd47fa51f022126106b5b2357f46467",next="e".repeat(40);
 const file="supabase/migrations/20261220184625_restrict_registry_contact_columns.sql";
 const entry="100644 blob 91ac0b103288a65ca81311f63e8c63d624943b33\t"+file;
 const git=([cmd,ref,separator,path])=>{
  assert.deepEqual([cmd,separator,path],["ls-tree","--",file]);
  return ref===merge?entry:"";
 };
 const args={chain:[merge,next],index:0,parent,paths:[file],git};
 assert.ok(isRegistryReceiptPair(args));
 assert.ok(isRegistryReceiptPair({...args,index:1,parent:merge}));
 for(const bad of [{chain:[merge]},{chain:[next,merge]},{index:2},{parent:next},
   {paths:[file,"supabase/migrations/other.sql"]},{paths:["migrations/other.sql"]},
   {git:()=>""},{git:()=>entry},{git:parts=>git(parts).replace("100644","100755")},
   {git:parts=>parts[1]===next?entry:git(parts)}])
  assert.equal(isRegistryReceiptPair({...args,...bad}),false);
});
