// Trusted QA-only redirect resolver. It never follows a URL outside the exact
// preview origin and never logs query strings, credentials or response bodies.
const redirects=new Set([301,302,303,307,308]);
export const isNavigationRedirect=status=>redirects.has(status);
export async function resolvePreviewNavigation(input,{origin,fetchPage,validate,maxHops=7}){
 let current=validate(input);const hops=[],seen=new Set();
 for(let i=0;i<=maxHops;i++){
  if(seen.has(current.href))throw Error("Redirect cycle.");
  seen.add(current.href);
  const response=await fetchPage(current);
  const status=response.status,location=response.headers.get("location");
  await response.body?.cancel();
  hops.push({path:current.pathname,status});
  if(!isNavigationRedirect(status)){
   if(status<200||status>=300)throw Error("Preview response HTTP "+status+" at "+current.pathname);
   return {target:current,hops,external:false};
  }
  if(!location)throw Error("Expected redirect contract: "+current.pathname+" has no Location.");
  const next=new URL(location,current);
  if(next.protocol!=="https:"||next.username||next.password||next.port)throw Error("Unsafe booking redirect.");
  if(next.origin!==origin)return {target:next,hops,external:true};
  // Preserve fragments using browser redirect semantics where Location omits one.
  if(!location.includes("#"))next.hash=current.hash;
  current=validate(next);
 }
 throw Error("Redirect cycle.");
}
