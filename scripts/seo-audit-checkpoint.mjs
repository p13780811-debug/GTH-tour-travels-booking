/**
 * Checkpointed read-only audit. Results are scoped to this process and exact
 * discovered manifest. No historical report can make an unchecked URL pass.
 * A retry is permitted ONLY for explicitly transient public source failures.
 */
export async function auditWithCheckpoint(paths,check,{retryTransient=false,checkpoint=()=>{},sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),now=()=>performance.now()}={}){
 if(!Array.isArray(paths)||!paths.length||new Set(paths).size!==paths.length||paths.some(p=>typeof p!=="string"||!p.startsWith("/")||p.startsWith("//")))throw Error("Invalid audit manifest");
 const completed=new Map(),attempts=new Map();
 let retried=0,recovered=0,firstPass=0;
 const emit=phase=>checkpoint({phase,firstPass,retried,recovered,results:paths.filter(p=>completed.has(p)).map(p=>({...completed.get(p),attempts:attempts.get(p)})),pending:paths.filter(p=>!completed.has(p))});
 async function run(path){
  const result=await check(path);
  if(!result||result.path!==path||!Array.isArray(result.errors)||!Array.isArray(result.warnings)||!Array.isArray(result.issues))throw Error("Invalid audit result identity");
  completed.set(path,result);attempts.set(path,(attempts.get(path)||0)+1);
 }
 for(let i=0;i<paths.length;i+=4){
  await Promise.all(paths.slice(i,i+4).map(run));
  emit("initial");
 }
 firstPass=[...completed.values()].filter(r=>r.errors.length===0).length;
 // No blanket rerun: retain successful pages, and do not retry permanent
 // canonical defects, denied quota, invalid robots or missing notices.
 const failed=paths.filter(p=>completed.get(p).errors.length&&completed.get(p).retryable===true);
 if(retryTransient&&failed.length){
  await sleep(15000);
  for(const path of failed){
   const started=now();retried++;
   await run(path);
   if(!completed.get(path).errors.length)recovered++;
   emit("retry");
   // Avoid a parallel retry burst or an audit-induced source overload.
   if(path!==failed.at(-1))await sleep(Math.max(0,3000-(now()-started)));
  }
 }
 emit("complete");
 return {results:paths.map(p=>completed.get(p)),firstPass,retried,recovered};
}
