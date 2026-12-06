// Pure release policy: no credentials, no network or database calls.
const safePublic=/^(?:public\/(?:images|partners)\/[^/].*\.(?:webp|png|jpe?g|svg|avif)|src\/(?:app|components)\/.*\.module\.css)$/;
const nonRuntime=/^(?:docs\/|tests\/|\.github\/workflows\/|README\.md$)/;
export function classifyRelease(paths){
 if(!Array.isArray(paths)||!paths.length||paths.some(p=>typeof p!=="string"||p.includes("..")||p.startsWith("/")))throw Error("Invalid release paths");
 const runtime=paths.filter(p=>!nonRuntime.test(p));
 if(!runtime.length)return "none";
 // Conservative initial scope: all unknown, executable, data and security changes remain protected.
 return runtime.every(p=>safePublic.test(p))?"routine":"protected";
}
export function verifyMergedEvidence({commit,pr,main,files,runs,checks,required}){
 const sha=/^[a-f0-9]{40}$/;
 if(!sha.test(commit?.sha||"")||commit.sha!==main||!pr?.merged||pr.merge_commit_sha!==main||
  pr.base?.ref!=="main"||pr.head?.repo?.full_name!=="p13780811-debug/GTH-tour-travels-booking"||
  !sha.test(pr.head.sha)||commit.parents?.length!==2||commit.parents[1].sha!==pr.head.sha||
  commit.tree?.sha!==pr.headTree)throw Error("Merge provenance or exact tree mismatch");
 if(files.length!==pr.changed_files)throw Error("Incomplete changed file inventory");
 const risk=classifyRelease(files);
 if(risk==="none")return risk;
 if(!Array.isArray(runs)||!runs.length||runs.some(r=>r.head_sha!==pr.head.sha||r.event!=="pull_request"||r.status!=="completed"||r.conclusion!=="success"))throw Error("PR CI evidence not fully successful");
 for(const name of required)if(!runs.some(r=>r.name===name))throw Error("Missing required workflow: "+name);
 const skip=new Set(["repair","maharera-authorized-daily-ingestion","Supabase Preview"]);
 if(!checks.length||checks.some(c=>c.head_sha!==pr.head.sha||c.status!=="completed"||!(c.conclusion==="success"||c.conclusion==="skipped"&&skip.has(c.name))))throw Error("Incomplete or failed PR check evidence");
 return risk;
}
