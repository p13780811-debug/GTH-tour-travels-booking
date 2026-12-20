import test from "node:test";
import assert from "node:assert/strict";
import {classifyRelease,verifyMergedEvidence,impactPlan,assertReleaseBaseline,classifyIncident,verifyProtectedPreviewReceipt,resolveApplicationMerge,assertPr309Recovery} from "../scripts/release-policy.mjs";
const a="a".repeat(40),b="b".repeat(40),t="c".repeat(40);
const fixture=()=>({main:a,commit:{sha:a,parents:[{sha:"d".repeat(40)},{sha:b}],tree:{sha:t}},pr:{merged:true,merge_commit_sha:a,base:{ref:"main"},head:{sha:b,repo:{full_name:"p13780811-debug/GTH-tour-travels-booking"}},headTree:t,changed_files:1},files:["public/images/city.webp"],runs:[{name:"build",head_sha:b,event:"pull_request",status:"completed",conclusion:"success"}],checks:[{name:"build",head_sha:b,status:"completed",conclusion:"success"}],required:["build"]});
test("routine static media and local CSS, nonruntime documentation, protected executable changes",()=>{assert.equal(classifyRelease(["public/images/city.webp"]),"routine");assert.equal(classifyRelease(["src/app/tours/Page.module.css"]),"routine");assert.equal(classifyRelease(["docs/ops.md"]),"none");for(const path of ["src/app/api/destination/route.ts","scripts/cloudflare-worker.mjs","src/app/globals.css","src/lib/supabase/travel-public-client.ts","package-lock.json","middleware.ts","supabase/migrations/new.sql","public/sw.js"])assert.equal(classifyRelease([path]),"protected");assert.throws(()=>classifyRelease(["../x"]));});
test("verified exact PR evidence can be reused without database calls",()=>assert.equal(verifyMergedEvidence(fixture()),"routine"));
test("wrong tree, failed CI, missing required gate, wrong SHA and partial paths fail closed",()=>{for(const mutate of [x=>x.pr.headTree=a,x=>x.runs[0].conclusion="failure",x=>x.required=["missing"],x=>x.checks[0].head_sha=a,x=>x.pr.changed_files=2,x=>x.pr.head.repo.full_name="other/repo",x=>x.commit.parents[1].sha=a]){const f=fixture();mutate(f);assert.throws(()=>verifyMergedEvidence(f));}});

test("destination correction scope excludes external probes, shared lookup includes mobile",()=>{
 const p=impactPlan(["src/app/destinations/[slug]/page.tsx"]);
 assert.deepEqual(p.domains,["destinations"]);assert.equal(p.targetedDestination,true);assert.equal(p.externalSourceProbe,false);
 const shared=impactPlan(["src/lib/destinations/country.ts"]);
 assert.deepEqual(shared.domains,["destinations","mobile"]);assert.equal(shared.shared,true);assert.equal(shared.risk,"protected");
 assert.equal(impactPlan(["src/app/destinations/loading.tsx","src/lib/tender/catalog.ts"]).domains.includes("tender"),true);
});
test("never deploy unreviewed cumulative runtime changes or mixed workflow changes",()=>{
 const receipt={source:a,version:"12345678-1234-1234-1234-123456789abc"};
 assert.doesNotThrow(()=>assertReleaseBaseline(receipt,[]));
 assert.doesNotThrow(()=>assertReleaseBaseline(receipt,["docs/ops.md",".github/workflows/old.yml"]));
 assert.throws(()=>assertReleaseBaseline(receipt,["src/app/destinations/[slug]/page.tsx"]));
 assert.throws(()=>assertReleaseBaseline({},[]));
 assert.equal(classifyRelease(["public/images/city.webp",".github/workflows/change.yml"]),"protected");
});
test("external outage is never a rollback trigger; genuine version-specific regression requires evidence",()=>{
 assert.equal(classifyIncident({kind:"external-source",changed:true,firstPartyContractFailed:true,priorVersionHealthy:true}),"independent-incident");
 assert.equal(classifyIncident({kind:"application",changed:true,firstPartyContractFailed:true,priorVersionHealthy:true}),"rollback-candidate");
 assert.equal(classifyIncident({kind:"application",changed:true,firstPartyContractFailed:true,priorVersionHealthy:false}),"investigate");
});

test("exact operational scripts do not force a Worker rebuild, unknown executable files stay protected",()=>{
 const paths=["scripts/monitor-seo.mjs","scripts/public_read_keepalive.py","scripts/seo-audit-checkpoint.mjs","scripts/tenders/global_ingestion.py",
 "scripts/run-maharera-manual-pilot.py",
 "data/maharera/pilots/askrera-thane-raigad-2026-12-17-pilot-25.csv"];
 assert.equal(classifyRelease(paths),"none");
 assert.doesNotThrow(()=>assertReleaseBaseline({source:a,version:"12345678-1234-1234-1234-123456789abc"},paths));
 assert.equal(classifyRelease([...paths,"public/images/city.webp"]),"protected");
 assert.equal(classifyRelease(["scripts/tenders/new-runtime.ts"]),"protected");
 assert.equal(classifyRelease([...paths,"src/app/destinations/[slug]/page.tsx"]),"protected");
});

test("protected production requires exact reusable preview receipt for PR320 and any reviewed PR",()=>{
 const path=".github/workflows/cloudflare-protected-preview.yml";
 const fixture=(pr=320)=>({pr,run:{id:123,event:"workflow_dispatch",status:"completed",conclusion:"success",path,head_branch:"main",head_sha:b},job:{name:"stage",run_id:123,status:"completed",conclusion:"success"},receipt:{source:b,tree:t,targetCommit:a,targetPr:pr,runId:"123",previewVersion:"12345678-1234-1234-1234-123456789abc"},expectedSource:b,expectedTree:t,expectedTargetCommit:a});
 assert.equal(verifyProtectedPreviewReceipt(fixture()),true);
 assert.equal(verifyProtectedPreviewReceipt(fixture(987)),true);
 for(const mutate of [x=>x.receipt=undefined,x=>x.pr=321,x=>x.run.conclusion="failure",x=>x.run.event="push",x=>x.run.head_branch="other",x=>x.job.conclusion="failure",x=>x.job.run_id=124,x=>x.receipt.source=a,x=>x.receipt.tree=a,x=>x.receipt.targetCommit=b,x=>x.receipt.targetPr=321,x=>x.receipt.runId="124",x=>x.receipt.previewVersion="",x=>x.run.path="other.yml",x=>x.run.head_sha=a]){const f=fixture();mutate(f);assert.throws(()=>verifyProtectedPreviewReceipt(f));}
});

test("first-parent walkback permits only release controls and rejects intervening runtime changes",()=>{
 const d="d".repeat(40),e="e".repeat(40),f="f".repeat(40);
 const app={sha:a,parents:[{sha:d},{sha:e}]},control={sha:b,parents:[{sha:a},{sha:f}]},current={sha:t,parents:[{sha:b}]};
 const commits=new Map([[a,app],[b,control],[t,current]]);
 const paths=new Map([[d+a,["src/app/flights/page.tsx"]],[a+b,["scripts/cloudflare-stage.mjs",".github/workflows/cloudflare-protected-preview.yml"]],[b+t,["scripts/release-evidence.mjs"]],[a+t,["scripts/cloudflare-stage.mjs","scripts/release-evidence.mjs"]],[a+a,[]],[b+b,[]]]);
 const args={current,getCommit:id=>commits.get(id),changedPaths:(from,to)=>paths.get(from+to),expectedCommit:a};
 assert.equal(resolveApplicationMerge(args),app);
 assert.equal(resolveApplicationMerge({...args,current:app}),app);
 assert.equal(classifyRelease(["scripts/cloudflare-stage.mjs"]),"none");
 assert.equal(classifyRelease(["scripts/cloudflare-stage.mjs","public/images/x.webp"]),"protected");
 assert.equal(classifyRelease(["scripts/cloudflare-worker.mjs"]),"protected");
 paths.set(a+b,["src/app/flights/page.tsx"]);
 assert.throws(()=>resolveApplicationMerge(args),/Runtime change/);
 assert.equal(resolveApplicationMerge({...args,current:control,expectedCommit:""}),control);
 paths.set(a+b,["scripts/cloudflare-stage.mjs"]);
 paths.set(a+t,["src/app/globals.css"]);
 assert.throws(()=>resolveApplicationMerge(args),/exact application merge/);
 assert.throws(()=>resolveApplicationMerge({...args,expectedCommit:"bad"}),/Invalid release target/);
});

test("valid Next catch-all routes and traversal protection",()=>{
 for(const p of ["src/app/hotels/@spotlight/[...path]/page.tsx","src/app/[[...slug]]/page.tsx"])assert.equal(classifyRelease([p]),"protected");
 for(const p of ["../x","src/../x","src/./x","src//x","/src/x","src\\\\..\\\\x","src/"])assert.throws(()=>classifyRelease([p]));
});
test("only a verified schedule-only source monitor skip is accepted",()=>{
 const f=fixture(),url="https://github.com/p13780811-debug/GTH-tour-travels-booking/actions/runs/123/job/";
 f.runs.push({id:123,name:"GTH Tender Official Source Diagnostics",path:".github/workflows/tender-sources-diagnostics.yml",head_sha:b,event:"pull_request",status:"completed",conclusion:"success"});
 f.checks.push({name:"verify-open-source-schemas",head_sha:b,status:"completed",conclusion:"success",details_url:url+"1"},{name:"live-official-source-monitor",head_sha:b,status:"completed",conclusion:"skipped",details_url:url+"2"});
 assert.equal(verifyMergedEvidence(f),"routine");
 f.checks[2].details_url=url.replace("/123/","/124/")+"2";assert.throws(()=>verifyMergedEvidence(f));
 f.checks[2].details_url=url+"2";f.checks[1].conclusion="failure";assert.throws(()=>verifyMergedEvidence(f));
 f.checks[1].conclusion="success";f.checks[2].conclusion="failure";assert.throws(()=>verifyMergedEvidence(f));
});
test("PR309 recovery allows exact release-control files only",()=>{
 const candidate={sha:"69ab958ff324dcce9bf19327db617ff09528c138"};
 const current={sha:a,parents:[{sha:candidate.sha}]};
 const paths=["scripts/release-evidence.mjs","scripts/release-policy.mjs","tests/release-policy.test.mjs"];
 assert.doesNotThrow(()=>assertPr309Recovery({current,candidate,paths}));
 assert.throws(()=>assertPr309Recovery({current,candidate,paths:[...paths,"src/app/page.tsx"]}));
 assert.throws(()=>assertPr309Recovery({current:{...current,parents:[{sha:b}]},candidate,paths}));
});

test("the manual registry pilot cannot exempt other data or Worker changes",()=>{
 const pilot=["scripts/run-maharera-manual-pilot.py","data/maharera/pilots/askrera-thane-raigad-2026-12-17-pilot-25.csv"];
 assert.equal(classifyRelease([...pilot,"tests/test_maharera_manual_pilot.py",".github/workflows/gth-maharera-import.yml"]),"none");
 for(const path of ["data/maharera/pilots/other.csv","scripts/run-maharera.py","src/middleware.ts","supabase/migrations/next.sql"])
  assert.equal(classifyRelease([...pilot,path]),"protected");
});
