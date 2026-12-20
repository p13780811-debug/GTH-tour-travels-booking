// Pure impact and evidence accounting; unknown paths fail closed.
const repo="p13780811-debug/GTH-tour-travels-booking";
const sha=/^[a-f0-9]{40}$/;
const control=/^(?:docs\/|tests\/|README\.md$|\.github\/workflows\/|scripts\/release-[^/]+\.(?:mjs|py)$|scripts\/reuse-main-ci\.mjs$)/;
// Exact independently scheduled scripts, not Worker runtime modules.
export const operationOnlyPaths=Object.freeze(["scripts/monitor-seo.mjs","scripts/public_read_keepalive.py","scripts/seo-audit-checkpoint.mjs","scripts/tenders/global_ingestion.py",
 "scripts/run-maharera-manual-pilot.py",
 "data/maharera/pilots/askrera-thane-raigad-2026-12-17-pilot-25.csv"]);
// Exact staging operator is release control, not an application runtime module.
const stageControl="scripts/cloudflare-stage.mjs";
const isControl=path=>control.test(path)||path===stageControl||path==="scripts/cloudflare-release-pr273.mjs"||operationOnlyPaths.includes(path);
const media=/^public\/(?:images|partners)\/[^/].*\.(?:webp|png|jpe?g|svg|avif)$/;
const localStyle=/^src\/(?:app|components)\/.*\.module\.css$/;
const destinationPage=/^src\/(?:app\/destinations\/(?:\[slug\]\/page\.tsx|FeaturedDestinations\.tsx|loading\.tsx)|components\/destination\/[^/]+\.tsx)$/;
const pillarRules=[
 ["destinations",/^src\/(?:app\/destinations\/|components\/destination\/|lib\/destinations\/|lib\/mobile\/destination-catalog\.ts$)/],
 ["tours",/^src\/(?:app\/(?:tours|activities|attractions)\/|components\/tours\/|lib\/tours\/)/],
 ["hotels",/^src\/(?:app\/hotels\/|components\/hotel\/|lib\/travel\/(?:hotel|nuitee))/],
 ["tender",/^(?:src\/(?:app\/tender\/|components\/tender\/|lib\/tender\/|app\/api\/tender\/)|scripts\/tenders\/)/],
 ["real-estate",/^src\/(?:app\/real-estate\/|components\/real-estate\/|lib\/real-estate\/|app\/api\/real-estate\/)/],
 ["mobility",/^src\/(?:app\/mobility\/|lib\/mobility\/|app\/api\/mobility\/)/],
 ["transport",/^src\/(?:app\/(?:flights|train|bus|ferry|cruises|transfers|cars)\/|components\/flights\/)/],
 ["events",/^src\/(?:app\/(?:tickets|stadiums)\/|lib\/travel\/stadium)/],
];
export function impactPlan(paths){
 if(!Array.isArray(paths)||paths.some(p=>typeof p!=="string"||!p||p.startsWith("/")||p.includes("\\")||p.includes("\0")||p.split("/").some(part=>part===""||part==="."||part==="..")))throw Error("Invalid release paths");
 const runtime=paths.filter(p=>!isControl(p)),domains=new Set();
 let shared=false;
 for(const path of runtime){
   const found=pillarRules.filter(([,pattern])=>pattern.test(path));
   for(const [domain] of found)domains.add(domain);
   if(path.startsWith("src/lib/destinations/")||path.includes("destination-catalog.ts")){domains.add("mobile");shared=true;}
   else if(!found.length&&!media.test(path)&&!localStyle.test(path))shared=true;
 }
 const controlChanged=paths.some(p=>p.startsWith(".github/workflows/")||p.startsWith("scripts/release-")||p==="scripts/reuse-main-ci.mjs"||p===stageControl||p==="scripts/cloudflare-release-pr273.mjs"||operationOnlyPaths.includes(p));
 const risk=!runtime.length?"none":controlChanged||shared?"protected":runtime.every(p=>media.test(p)||localStyle.test(p))?"routine":"protected";
 // Executable page fixes get an explicit affected domain, not permission to skip security or deploy blindly.
 const targetedDestination=runtime.length>0&&runtime.every(p=>destinationPage.test(p)||media.test(p)||localStyle.test(p))&&domains.has("destinations");
 return {risk,domains:[...domains].sort(),shared,controlChanged,targetedDestination,externalSourceProbe:false};
}
export const classifyRelease=paths=>impactPlan(paths).risk;
export function assertExactMerge({commit,pr,main}){
 if(!sha.test(commit?.sha||"")||commit.sha!==main||!pr?.merged||pr.merge_commit_sha!==main||
  pr.base?.ref!=="main"||pr.head?.repo?.full_name!==repo||!sha.test(pr.head.sha)||
  commit.parents?.length!==2||commit.parents[1].sha!==pr.head.sha||commit.tree?.sha!==pr.headTree)throw Error("Merge provenance or exact tree mismatch");
}
export function verifyMergedEvidence({commit,pr,main,files,runs,checks,required}){
 assertExactMerge({commit,pr,main});
 if(files.length!==pr.changed_files)throw Error("Incomplete changed file inventory");
 const risk=classifyRelease(files);
 if(risk==="none")return risk;
 verifyPRChecks({head:pr.head.sha,runs,checks,required});
 return risk;
}
export function verifyPRChecks({head,runs,checks,required}){
 if(!sha.test(head||""))throw Error("Invalid PR head");
 if(!Array.isArray(runs)||!runs.length||runs.some(r=>r.head_sha!==head||r.event!=="pull_request"||r.status!=="completed"||r.conclusion!=="success"))throw Error("PR CI evidence not fully successful");
 for(const name of required)if(!runs.some(r=>r.name===name))throw Error("Missing required workflow: "+name);
 const skip=new Set(["repair","maharera-authorized-daily-ingestion","Supabase Preview"]);
 // This source monitor is intentionally schedule/manual-only. Its paired offline
 // schema job and exact PR workflow must have succeeded; never accept a failure.
 const officialMonitorSkipped=c=>c.name==="live-official-source-monitor"&&runs.some(r=>
  r.name==="GTH Tender Official Source Diagnostics"&&r.path===".github/workflows/tender-sources-diagnostics.yml"&&
  c.details_url?.startsWith("https://github.com/"+repo+"/actions/runs/"+r.id+"/job/")&&
  checks.some(x=>x.name==="verify-open-source-schemas"&&x.head_sha===head&&x.status==="completed"&&x.conclusion==="success"&&x.details_url?.startsWith("https://github.com/"+repo+"/actions/runs/"+r.id+"/job/")));
 if(!checks.length||checks.some(c=>c.head_sha!==head||c.status!=="completed"||!(c.conclusion==="success"||c.conclusion==="skipped"&&(skip.has(c.name)||officialMonitorSkipped(c)))))throw Error("Incomplete or failed PR check evidence");
 return true;
}
export function assertReleaseBaseline(receipt,previousChanges){
 if(!sha.test(receipt?.source||"")||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receipt?.version||""))throw Error("Missing verified production baseline");
 if(classifyRelease(previousChanges)!=="none")throw Error("Unreleased application changes precede this merge; require consolidated review");
}
export function classifyIncident({kind,changed,firstPartyContractFailed,priorVersionHealthy}){
 if(kind==="external-source")return "independent-incident";
 if(kind==="application"&&changed&&firstPartyContractFailed&&priorVersionHealthy)return "rollback-candidate";
 return "investigate";
}

// Walk only first-parent history, never skip an application change or trust a direct push.
export function resolveApplicationMerge({current,getCommit,changedPaths,expectedCommit=""}){
 if(!sha.test(current?.sha||"")||expectedCommit&&!sha.test(expectedCommit))throw Error("Invalid release target SHA");
 let commit=current;
 for(let hops=0;hops<=50;hops++){
  if(!commit.parents?.length||!sha.test(commit.parents[0].sha))throw Error("No application merge in bounded history");
  const parentSha=commit.parents[0].sha;
  if(classifyRelease(changedPaths(parentSha,commit.sha))!=="none"){
   if(expectedCommit&&commit.sha!==expectedCommit)throw Error("Runtime change precedes requested target; refusing walkback");
   if(commit.parents.length!==2||classifyRelease(changedPaths(commit.sha,current.sha))!=="none")throw Error("Target is not an exact application merge");
   return commit;
  }
  const parent=getCommit(parentSha);
  if(parent?.sha!==parentSha)throw Error("First-parent provenance mismatch");
  commit=parent;
 }
 throw Error("Control-only walkback exceeded bound");
}

export const protectedPreviewWorkflow=".github/workflows/cloudflare-protected-preview.yml";
export function verifyProtectedPreviewReceipt({pr,run,job,receipt,expectedSource,expectedTree,expectedTargetCommit}){
 if(!Number.isSafeInteger(pr)||pr<1||!Number.isSafeInteger(run?.id)||run.id<1||run.event!=="workflow_dispatch"||run.status!=="completed"||run.conclusion!=="success"||
 run.path!==protectedPreviewWorkflow||run.head_branch!=="main"||run.head_sha!==expectedSource||
 job?.name!=="stage"||job.run_id!==run.id||job.status!=="completed"||job.conclusion!=="success"||
 receipt?.source!==expectedSource||receipt?.tree!==expectedTree||receipt?.targetCommit!==expectedTargetCommit||receipt?.targetPr!==pr||receipt?.runId!==String(run.id)||
 !sha.test(expectedSource||"")||!sha.test(expectedTree||"")||!sha.test(expectedTargetCommit||"")||
 !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receipt?.previewVersion||""))throw Error("Exact successful protected preview receipt missing");
 return true;
}

// One-time, exact PR309 release-control recovery. No runtime or workflow delta.
export function assertPr309Recovery({current,candidate,paths}){
 const expected="69ab958ff324dcce9bf19327db617ff09528c138";
 const allowed=["scripts/release-evidence.mjs","scripts/release-policy.mjs","tests/release-policy.test.mjs"];
 if(!sha.test(current?.sha||"")||candidate?.sha!==expected||current.parents?.length!==1||current.parents[0].sha!==expected||
 !Array.isArray(paths)||paths.length!==allowed.length||[...paths].sort().some((p,i)=>p!==allowed[i])||classifyRelease(paths)!=="none")throw Error("Unapproved PR309 recovery delta");
}

// Exact owner-merged provenance for cumulative single-dispatch manual releases.
// This proves merge/squash provenance; it never substitutes for required CI.
export function assertOwnerMergedTree({commit,pr,headTree,mainAncestors}){
 const parents=commit?.parents;
 if(!sha.test(commit?.sha||"")||!sha.test(commit?.tree?.sha||"")||!pr?.merged||pr.merge_commit_sha!==commit.sha||
    pr.base?.ref!=="main"||pr.head?.repo?.full_name!==repo||!sha.test(pr.head?.sha||"")||
    pr.merged_by?.login!==repo.split("/")[0]||!Array.isArray(parents)||![1,2].includes(parents.length)||
    parents.some(parent=>!sha.test(parent?.sha||""))||!(mainAncestors instanceof Set)||!mainAncestors.has(parents[0].sha)||
    !sha.test(headTree||"")||(parents.length===2?parents[1].sha!==pr.head.sha:headTree!==commit.tree.sha))
   throw Error("Unreviewed merge or exact tree mismatch");
}
