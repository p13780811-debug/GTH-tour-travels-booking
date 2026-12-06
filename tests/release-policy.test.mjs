import test from "node:test";
import assert from "node:assert/strict";
import {classifyRelease,verifyMergedEvidence,impactPlan,assertReleaseBaseline,classifyIncident} from "../scripts/release-policy.mjs";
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
 const paths=["scripts/monitor-seo.mjs","scripts/public_read_keepalive.py","scripts/seo-audit-checkpoint.mjs","scripts/tenders/global_ingestion.py"];
 assert.equal(classifyRelease(paths),"none");
 assert.doesNotThrow(()=>assertReleaseBaseline({source:a,version:"12345678-1234-1234-1234-123456789abc"},paths));
 assert.equal(classifyRelease([...paths,"public/images/city.webp"]),"protected");
 assert.equal(classifyRelease(["scripts/tenders/new-runtime.ts"]),"protected");
 assert.equal(classifyRelease([...paths,"src/app/destinations/[slug]/page.tsx"]),"protected");
});
