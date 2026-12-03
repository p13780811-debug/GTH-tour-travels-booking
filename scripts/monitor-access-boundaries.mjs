import {pathToFileURL} from "node:url";

// Fixed anonymous read-only probes: never authenticate, follow redirects,
// collect response bodies or log arbitrary upstream headers/errors.
const origin="https://www.gthproglobal.com";
export const privateRoutes=Object.freeze([
  "/api/admin/overview", "/api/admin/leads",
  "/api/admin/intelligence-leads", "/api/admin/tender-services"
]);
const timeoutMs=10000, concurrency=2;
function directives(value){
  return (value||"").toLowerCase().split(",").map(v=>v.trim());
}
export function classifyAccess(response){
  const status=response.status;
  const controls=directives(response.headers.get("cache-control"));
  const edgeControls=["cdn-cache-control","cloudflare-cdn-cache-control"].flatMap(name=>directives(response.headers.get(name)));
  const cache=(response.headers.get("cf-cache-status")||"").trim().toUpperCase();
  const unsafe=[...controls,...edgeControls].some(v=>/^(public(?:=|$)|s-maxage\s*=|max-age\s*=\s*"?[1-9])/.test(v));
  const shared=["HIT","STALE","UPDATING","REVALIDATED"].includes(cache);
  const blocked=status===401||status===403;
  if(!blocked)return "unexpected_status";
  if(!controls.includes("no-store")||unsafe||shared)return "unsafe_cache";
  return "denied_no_store";
}
export async function auditAccess({fetcher=fetch,clock=()=>performance.now()}={}){
  const results=[];
  for(let i=0;i<privateRoutes.length;i+=concurrency){
    const rows=await Promise.all(privateRoutes.slice(i,i+concurrency).map(async path=>{
      const start=clock();
      let response;
      try{
        response=await fetcher(origin+path,{
          method:"GET",redirect:"manual",cache:"no-store",credentials:"omit",
          headers:{Accept:"application/json"},
          signal:AbortSignal.timeout(timeoutMs)
        });
        const outcome=classifyAccess(response);
        return {path,status:response.status,elapsed_ms:Math.max(0,Math.round(clock()-start)),outcome};
      }catch{
        return {path,status:0,elapsed_ms:Math.max(0,Math.round(clock()-start)),outcome:"network_or_timeout"};
      }finally{
        // Never buffer a possibly private response, or wait on cancellation.
        try{void response?.body?.cancel().catch(()=>{});}catch{}
      }
    }));
    results.push(...rows);
  }
  return {checks:results.length,failures:results.filter(r=>r.outcome!=="denied_no_store").length,results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=await auditAccess();
  console.log(JSON.stringify({kind:"anonymous_access_boundary",...report}));
  if(report.failures)process.exitCode=1;
}
